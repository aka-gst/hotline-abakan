// Закреплённая копия site-shell совпадает с манифестом тега байт в байт (п.38а), кнопка подключена.
const assert=require('assert'),fs=require('fs'),path=require('path'),crypto=require('crypto');
const game=path.resolve(__dirname,'../Game');const vendor=fs.readdirSync(path.join(game,'src/vendor')).filter(d=>d.startsWith('site-shell@'));
assert.strictEqual(vendor.length,1,'ровно одна копия site-shell');
const dir=path.join(game,'src/vendor',vendor[0]),m=JSON.parse(fs.readFileSync(path.join(dir,'MANIFEST.json')));
assert.strictEqual('site-shell@v'+m.version,vendor[0],'версия папки = версия манифеста');
for(const [f,sha] of Object.entries(m.files))assert.strictEqual(crypto.createHash('sha256').update(fs.readFileSync(path.join(dir,f))).digest('hex'),sha,'правлено руками: '+f);
const html=fs.readFileSync(path.join(game,'index.html'),'utf8');
assert(/<a id="toSite" href="https:\/\/aka-gst\.ru\/">НА САЙТ<\/a>/.test(html),'кнопка «НА САЙТ» на aka-gst.ru');
assert(html.includes(`./src/vendor/${vendor[0]}/src/index.js`)&&/attachExit\(document\.getElementById\('toSite'\)/.test(html),'кнопка подключена через общий модуль');
console.log('site-shell-12: OK');
