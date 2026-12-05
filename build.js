/* 把 love-coach/ 下的源码内联成一个零依赖的 HTML 文件
 * 用法：node build.js
 * 产出：index.html（GitHub Pages 用）、心动参谋.html（本地双击用，内容相同）
 */
const fs = require('fs');
const path = require('path');
const dir = path.join(__dirname, 'love-coach');

let html = fs.readFileSync(path.join(dir, 'index.html'), 'utf8');
const css = fs.readFileSync(path.join(dir, 'styles.css'), 'utf8');
const data = fs.readFileSync(path.join(dir, 'data.js'), 'utf8');
const app = fs.readFileSync(path.join(dir, 'app.js'), 'utf8');

const S1 = '<' + 'script src="data.js">' + '</' + 'script>';
const S2 = '<' + 'script src="app.js">' + '</' + 'script>';

html = html.replace('<link rel="stylesheet" href="styles.css">', () => '<style>\n' + css + '\n</style>');
html = html.replace(S1, () => '<' + 'script>\n' + data + '\n</' + 'script>');
html = html.replace(S2, () => '<' + 'script>\n' + app + '\n</' + 'script>');

const targets = ['index.html', '心动参谋.html'];
targets.forEach(name => fs.writeFileSync(path.join(__dirname, name), html));
console.log('built ' + (html.length / 1024).toFixed(1) + 'KB → ' + targets.join(' / '));
