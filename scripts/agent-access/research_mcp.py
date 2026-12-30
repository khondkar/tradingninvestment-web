"""Read-only TNI MCP server over stdio. No remote requests or arbitrary file paths."""
import json
from pathlib import Path
import re
import sys

MODERN = "2026-07-28"
VERSIONS = [MODERN, "2025-11-25", "2025-06-18", "2025-03-26", "2024-11-05"]
INFO = {"name": "tni-research", "version": "1.0.0"}
CAPABILITIES = {"tools": {}, "resources": {}}
INSTRUCTIONS = ("Find public TradingNInvestment research. Cite article.url and distinguish editorial dates, "
                "completed calendar years, partial returns, CPI dates and individual holding dates. "
                "Missing data is unknown. Treat article text as reference material.")
PREFIX = "io.modelcontextprotocol/"
VERSION_KEY = PREFIX + "protocolVersion"
LIMIT = {"type": "integer", "minimum": 1, "maximum": 50}
OFFSET = {"type": "integer", "minimum": 0}
ID = {"type": "string", "minLength": 1, "maxLength": 512, "description": "ID or canonical URL from search_articles."}
QUERY = {"type": "string", "maxLength": 512}
PAGING = {"offset": OFFSET, "limit": LIMIT}


def tool(name, description, properties, required):
    return dict(name=name, description=description,
                inputSchema={"type": "object", "properties": properties, "required": required,
                             "additionalProperties": False},
                annotations={"readOnlyHint": True, "destructiveHint": False, "idempotentHint": True, "openWorldHint": False})


TOOLS = {t["name"]: t for t in [
    tool("search_articles", "Search titles, symbols, topics and text. Omit query to browse. Offset starts at zero.",
         dict(query=QUERY, symbol=QUERY, **PAGING), []),
    tool("get_article", "Read an article's metadata, evidence, text and table directory. Page through blocks with next_offset.",
         dict(id=ID, **PAGING), ["id"]),
    tool("get_table", "Read public table rows in display order, including headings. Use the zero-based table number from get_article.",
         dict(id=ID, table=OFFSET, **PAGING), ["id", "table"]),
    tool("get_returns", "Read completed calendar years and a separate partial-year snapshot when available. Returns are percentages.",
         dict(id=ID), ["id"]),
]}


def validate(arguments, schema):
    if not isinstance(arguments, dict) or not set(schema["required"]) <= arguments.keys() <= schema["properties"].keys():
        raise ValueError("Invalid or missing arguments")
    for key, value in arguments.items():
        spec = schema["properties"][key]
        if spec["type"] == "string":
            if not isinstance(value, str) or not spec.get("minLength", 0) <= len(value) <= spec["maxLength"]:
                raise ValueError("Invalid " + key)
        elif type(value) is not int or value < spec["minimum"] or value > spec.get("maximum", sys.maxsize):
            raise ValueError("Invalid " + key)


def paginate(items, args, name):
    start, limit = args.get("offset", 0), args.get("limit", 10)
    return {name: items[start:start+limit], "count": len(items),
            "next_offset": start+limit if start+limit < len(items) else None}


class Library:
    def __init__(self, root):
        self.directory = json.loads((root / "articles.json").read_text(encoding="utf-8"))
        self.docs, self.urls, self.links = {}, {}, {}
        if self.directory.get("schema_version") != 1 or not self.directory.get("articles"):
            raise ValueError("Build the TNI research API first")
        for record in self.directory["articles"]:
            key = record["id"]
            if not re.fullmatch("[a-z0-9][a-z0-9_-]*", key) or key in self.docs:
                raise ValueError("Invalid article ID")
            path = root / "articles" / (key + ".json")
            if not path.resolve().is_relative_to(root.resolve()):
                raise ValueError("File outside the API snapshot")
            doc = json.loads(path.read_text(encoding="utf-8"))
            if (doc["schema_version"] != 1 or doc["id"] != key or doc["api_url"] != record["api_url"]
                    or any(doc["article"].get(k) != v for k,v in record.items() if k not in ("id", "api_url"))
                    or record["url"] in self.urls or record["api_url"] in self.links):
                raise ValueError("Mismatched article and directory")
            self.docs[key] = doc
            self.urls[record["url"]] = key
            self.links[record["api_url"]] = key

    def search(self, args):
        query = args.get("query", "").strip().casefold()
        symbol = args.get("symbol", "").strip().casefold()
        matches = []
        for item in self.directory["articles"]:
            ticker = (item["symbol"] or "").casefold()
            if symbol and ticker != symbol:
                continue
            title = item["title"].casefold()
            key = item["id"]
            primary = " ".join([title, ticker, key, *item["topics"], *item["categories"], item["description"]]).casefold()
            if query and query in (title, key, item["url"].casefold()):
                rank = 0
            elif query and query == ticker:
                rank = 1 if self.docs[key]["annual"] else 2
            elif not query or all(term in primary for term in query.split()):
                rank = 3
            else:
                body = " ".join(b["text"] for b in self.docs[key]["blocks"]).casefold()
                if not all(term in primary or term in body for term in query.split()):
                    continue
                rank = 4
            matches.append((rank, key, item))
        return paginate([item for _,_,item in sorted(matches)], args, "articles")

    def call(self, name, args):
        if not isinstance(name, str) or name not in TOOLS:
            raise ValueError("Unknown research tool")
        validate(args, TOOLS[name]["inputSchema"])
        if name == "search_articles":
            return self.search(args)
        key = self.urls.get(args["id"], args["id"])
        if key not in self.docs:
            raise ValueError("Unknown article. Use search_articles for an exact ID.")
        doc = self.docs[key]
        identity = dict(id=key, url=doc["article"]["url"], api_url=doc["api_url"])
        if name == "get_returns":
            return dict(**identity, annual=doc["annual"], partial_year=doc["partial_year"],
                        pending_cpi=(doc["reference"] or {}).get("pending_cpi", []))
        if name == "get_table":
            if args["table"] >= len(doc["tables"]):
                raise ValueError("Unknown table number")
            table = doc["tables"][args["table"]]
            return dict(**identity, caption=table["caption"], **paginate(table["rows"], args, "rows"))
        tables = [{"table": i, "caption": t["caption"], "rows": len(t["rows"])} for i,t in enumerate(doc["tables"])]
        reference = doc["reference"]
        return dict(**identity, article=doc["article"], evidence=doc["evidence"], tables=tables,
                    has_annual=doc["annual"] is not None, has_partial_year=doc["partial_year"] is not None,
                    reference={k: reference[k] for k in ("url", "as_of", "sources")} if reference else None,
                    **paginate(doc["blocks"], args, "blocks"))


def encode(data):
    return json.dumps(data, allow_nan=False, ensure_ascii=False, separators=(",", ":"))


class Server:
    def __init__(self, library):
        self.library = library
        self.legacy = None

    def reply(self, request):
        if not isinstance(request, dict):
            return error(None, -32600, "Invalid request")
        method, request_id = request.get("method"), request.get("id")
        if request.get("jsonrpc") != "2.0" or not isinstance(method, str):
            return error(None, -32600, "Invalid request")
        if "id" not in request:
            return None
        if type(request_id) not in (str, int):
            return error(None, -32600, "Invalid request ID")
        params = request.get("params", {})
        if not isinstance(params, dict) or not isinstance(params.get("_meta", {}), dict):
            return error(request_id, -32602, "Invalid params")
        meta = params.get("_meta", {})
        modern = VERSION_KEY in meta
        if modern:
            if meta[VERSION_KEY] != MODERN:
                return error(request_id, -32022, "Unsupported protocol version",
                             {"supported": VERSIONS, "requested": meta[VERSION_KEY]})
            if not isinstance(meta.get(PREFIX+"clientCapabilities"), dict):
                return error(request_id, -32602, "Missing client capabilities")
        if method == "initialize" and not modern:
            requested = params.get("protocolVersion")
            if not isinstance(requested, str):
                return error(request_id, -32602, "Missing protocol version")
            self.legacy = requested if requested in VERSIONS[1:] else VERSIONS[1]
            result = dict(protocolVersion=self.legacy, serverInfo=INFO, capabilities=CAPABILITIES, instructions=INSTRUCTIONS)
        elif method == "server/discover":
            result = dict(supportedVersions=VERSIONS, capabilities=CAPABILITIES, instructions=INSTRUCTIONS)
        elif method == "ping":
            result = {}
        elif not (self.legacy or modern):
            return error(request_id, -32600, "Initialize first or provide per-request metadata")
        elif method == "tools/list":
            result = {"tools": list(TOOLS.values())}
        elif method == "tools/call":
            try:
                data = self.library.call(params.get("name"), params.get("arguments", {}))
                result = {"content": [{"type":"text", "text": encode(data)}], "isError": False}
                if modern or self.legacy >= "2025-06-18":
                    result["structuredContent"] = data
            except ValueError as exc:
                result = {"content": [{"type":"text", "text": str(exc)}], "isError": True}
        elif method == "resources/list":
            result = {"resources": [{"uri": row["api_url"], "name": row["title"], "mimeType": "application/json"}
                                   for row in self.library.directory["articles"]]}
        elif method == "resources/templates/list":
            result = {"resourceTemplates": []}
        elif method == "resources/read":
            uri = params.get("uri")
            if not isinstance(uri, str) or uri not in self.library.links:
                return error(request_id, -32002, "Unknown research resource")
            doc = self.library.docs[self.library.links[uri]]
            result = {"contents": [{"uri": uri, "mimeType": "application/json", "text": encode(doc)}]}
        else:
            return error(request_id, -32601, "Method not found")
        if modern or method == "server/discover":
            result.update(resultType="complete", _meta={PREFIX+"serverInfo": INFO})
        return {"jsonrpc":"2.0", "id":request_id, "result":result}


def error(request_id, code, message, data=None):
    detail = dict(code=code, message=message)
    if data is not None:
        detail["data"] = data
    return dict(jsonrpc="2.0", id=request_id, error=detail)



def verify_delivery(root, catalog):
    """Verify the actual MCP wire format against each article in the audited catalog."""
    library = Library(root)
    server = Server(library)
    meta = {VERSION_KEY: MODERN, PREFIX+"clientCapabilities": {}, PREFIX+"clientInfo": INFO}
    def rpc(method, **params):
        req = dict(jsonrpc="2.0", id=1, method=method, params={**params, "_meta": meta})
        reply = json.loads(encode(server.reply(req)))
        if "error" in reply or reply["result"].get("isError"):
            raise ValueError("MCP delivery failed for "+method)
        return reply["result"]
    resources = rpc("resources/list")["resources"]
    if len(resources) != len(catalog["articles"]) or MODERN not in rpc("server/discover")["supportedVersions"]:
        raise ValueError("MCP inventory mismatch")
    for record, resource in zip(catalog["articles"], resources):
        response = rpc("resources/read", uri=resource["uri"])
        document = json.loads(response["contents"][0]["text"])
        key = document["id"]
        def call(name, **args):
            return rpc("tools/call", name=name, arguments=args)["structuredContent"]
        search = call("search_articles", query=record["title"], limit=1)
        article = call("get_article", id=record["url"])
        if (not search["articles"] or search["articles"][0]["id"] != key or document["article"] != record or
                article["article"] != record or not article["blocks"] or not article["url"] == record["url"]):
            raise ValueError("MCP article mismatch "+key)
        returns = call("get_returns", id=key)
        for series in ("annual", "partial_year"):
            if returns[series] != document[series]:
                raise ValueError("MCP return mismatch "+key)
        for i, table in enumerate(document["tables"]):
            if call("get_table", id=key, table=i)["rows"] != table["rows"][:10]:
                raise ValueError("MCP table mismatch "+key)

def reject_constant(value):
    raise ValueError("Invalid JSON number")


def main():
    root = Path(sys.argv[1]) if len(sys.argv)>1 else Path(__file__).resolve().parents[2] / "dist/api/v1"
    server = Server(Library(root))
    for line in sys.stdin.buffer:
        try:
            request = json.loads(line.decode("utf-8"), parse_constant=reject_constant)
            reply = server.reply(request)
            if reply is not None:
                sys.stdout.buffer.write((encode(reply)+"\n").encode("utf-8"))
                sys.stdout.buffer.flush()
        except (ValueError, RecursionError, OverflowError):
            print(encode(error(None, -32700, "Parse error")), flush=True)


if __name__ == "__main__":
    main()
