import runpy
import tempfile
import unittest
from pathlib import Path
from xml.etree import ElementTree as ET


generator = runpy.run_path(str(Path(__file__).resolve().parents[1] / "generate-image-sitemap.py"))


class ImageSitemapTest(unittest.TestCase):
    def test_average_return_chart_downloads(self):
        origin = generator["ORIGIN"]
        page = "/average-stock-market-return/"
        chart = "/data/us-stock-market-rolling-returns.png"
        gallery = "/images/research/average-stock-market-return/investment-growth.png"
        archive = "/wp-content/uploads/2015/12/Dow-Jones-History-1920-to-1940-r43.jpg"
        with tempfile.TemporaryDirectory() as directory:
            dist = Path(directory)
            for path in (chart, gallery, archive, "/data/other.png"):
                asset = dist / path.lstrip("/")
                asset.parent.mkdir(parents=True, exist_ok=True)
                asset.write_bytes(b"fixture")
            (dist / "sitemap.xml").write_text(
                f"<urlset><url><loc>{origin}{page}</loc></url></urlset>", encoding="utf-8")
            article = dist / page.strip("/")
            article.mkdir()
            (article / "index.html").write_text(
                f'<meta property="og:type" content="article">'
                f'<a href="{chart}" download>PNG</a>'
                f'<details><a href="{gallery}" download><img src="{gallery}" alt="Growth"></a></details>'
                f'<img src="{archive}" alt="Dow 1920 to 1940">'
                f'<a href="/data/other.png">Other data</a>', encoding="utf-8")

            generator["generate"](dist)
            xml = ET.parse(dist / "sitemap-images.xml")
            ns = {"s": generator["SITEMAP"], "image": generator["IMAGE"]}
            self.assertEqual(xml.findtext("s:url/s:loc", namespaces=ns), origin + page)
            urls = xml.findall("s:url/image:image/image:loc", ns)
            self.assertCountEqual([loc.text for loc in urls], [origin + p for p in (chart, gallery, archive)])
