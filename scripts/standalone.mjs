// Package the same production build for double-click offline play.
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const asset = (path) => readFileSync(join('dist', path), 'utf8')
const html = asset('index.html')
const js = asset(html.match(/src="([^"]+\.js)"/)[1])
const css = asset(html.match(/href="([^"]+\.css)"/)[1]).replace(
  /url\(["']?\.\/([^"')]+\.woff2)["']?\)/g,
  (_, font) =>
    'url(data:font/woff2;base64,' + readFileSync(join('dist/assets', font)).toString('base64') + ')',
)
if (!css.includes('base64,') || css.includes('.woff2')) throw Error('Missing embedded font')
const license = readFileSync('node_modules/galmuri/dist/LICENSE.txt', 'utf8')
writeFileSync('dist/Galmuri-LICENSE.txt', license)
writeFileSync(
  '대학원생 키우기.html',
  html
    .replace(/<link rel="stylesheet"[^>]*>/, () => '<style>' + css + '</style>')
    .replace(
      /<script [^>]*><\/script>/,
      () => '<script type="module">' + js.replaceAll('</script', '<\\/script') + '</script>',
    )
    .replace('</body>', () => '<!-- ' + license + ' -->\n</body>'),
)
