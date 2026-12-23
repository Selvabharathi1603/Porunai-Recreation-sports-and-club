const fs=require("fs"),path=require("path"),ts=require("../../frontend/node_modules/typescript");
const root=process.cwd(),base=path.join(root,"frontend/src"),assets=new Map(),edits=[];
function walk(dir){return fs.readdirSync(dir,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(path.join(dir,e.name)):[path.join(dir,e.name)])}
const pattern=/\.(png|jpe?g|webp|avif|gif|svg|ico)(?:[?#].*)?$/i;
function add(source,file){if(!source||!pattern.test(source)||!/^\/(?!\/)|^https?:\/\//.test(source))return;let key;try{key=decodeURI(source)}catch{return}const x=assets.get(key)||{source:key,label:path.basename(key).replace(/[-_]/g," "),usages:[]};if(file&&!x.usages.includes(file))x.usages.push(file);assets.set(key,x)}
for(const f of walk(path.join(root,"frontend/public")))if(pattern.test(f))add("/"+path.relative(path.join(root,"frontend/public"),f).replaceAll("\\","/"),"");
for(const f of walk(base).filter(f=>/\.tsx?$/.test(f)&&!f.includes("node_modules"))){const s=fs.readFileSync(f,"utf8"),sf=ts.createSourceFile(f,s,ts.ScriptTarget.Latest,true,f.endsWith(".tsx")?ts.ScriptKind.TSX:ts.ScriptKind.TS);function visit(n){if(ts.isStringLiteralLike(n))add(n.text,path.relative(base,f).replaceAll("\\","/"));ts.forEachChild(n,visit)}visit(sf)}
fs.writeFileSync(path.join(root,"backend/src/config/managedImages.json"),JSON.stringify([...assets.values()],null,2));
console.log("Inventory",assets.size);
