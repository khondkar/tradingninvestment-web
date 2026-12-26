import { mkdirSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import sharp from 'sharp'

// File names and srcset sizes from the archived WordPress pages. Keep the
// original spelling and case so that old citations and image embeds resolve.
const charts: [string, string[]][] = [
  ['2015/12/Dow-Jones-History-1920-to-1940-r43.jpg', []],
  ['2015/12/Dow-Jones-Industrial-Average-History-Chart.png', ['185x300', '632x1024']],
  ['2016/03/Dow-Jones-Chart-2001-2010.jpg', ['1024x824', '300x241', '768x618']],
  ['2016/03/Dow-Jones-History-1920-to-1940.jpg', ['1024x844', '300x247', '768x633']],
  ['2016/03/Dow-Jones-History-1941-to-1960-...png', ['1024x504', '300x148', '768x378']],
  ['2016/03/Dow-Jones-Industrial-Average-History-Chart-1961-to-1980.jpg', ['1024x834', '300x244', '768x625']],
  ['2016/03/Dow-Jones-Industrial-Average-History-Chart-1981-to-1990.jpg', ['1024x834', '300x244', '768x625']],
  ['2016/03/Dow-Jones-Industrial-Average-History-Chart-1991-to-2000.jpg', ['1024x824', '300x241', '768x618']],
  ['2016/03/Dow-jones-Chart-2011-to-2015.jpg', ['1024x824', '1068x859', '300x241', '522x420', '696x560', '768x618']],
  ['2016/11/Dow-Jones-Inustrial-Average-Chart-2011-2016.com_.png', []],
  ['2016/12/Dow-Jones-Inustrial-Average-Chart-100-Years.png', ['1068x1480', '217x300', '696x964', '739x1024', '768x1064']],
]

export async function writeDowImageSizes(root: string, output: string) {
  const generated: string[] = []
  for (const [file,sizes] of charts) {
    const source = resolve(root, 'public/wp-content/uploads', file)
    const target = resolve(output, 'wp-content/uploads', file)
    mkdirSync(dirname(target), {recursive:true})
    const image = sharp(source)
    const original = await image.metadata()
    for (const size of sizes) {
      const [width,height] = size.split('x').map(Number)
      if (width > original.width || height > original.height) throw Error('Undersized archive chart: '+file)
      const path = target.replace(/\.(jpg|png)$/, '-'+size+'.$1')
      const resize = image.clone().resize(width, height, {fit:'fill'})
      if (original.format === 'jpeg') resize.jpeg({quality:92, chromaSubsampling:'4:4:4'})
      await resize.toFile(path)
      generated.push(path)
    }
  }
  return generated
}
