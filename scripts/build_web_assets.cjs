// Run from the project with sharp@0.35.6 and gltfpack@1.3.0 available to Node.
// Rebuild only delivery assets. Original PNG and GLB files stay intact.
const fs = require("node:fs");
const path = require("node:path");
const { execFileSync } = require("node:child_process");
const sharp = require("sharp");
const root = path.resolve(__dirname, "..");
const pack = path.join(path.dirname(require.resolve("gltfpack")), "cli.js");

async function build() {
  const sources = ["index.html","script.js"].map(name => fs.readFileSync(path.join(root,name),"utf8")).join("\n");
  const images = new Set(sources.match(/assets\/images\/(?:shop\/)?[\w-]+\.webp/g) || []);
  for (const image of images) {
    if (["daisy.webp", "lily.webp", "sunflowers.webp"].includes(path.basename(image))) continue;
    const input = path.join(root, image.replace(/\.webp$/, ".png"));
    if (!fs.existsSync(input)) continue;
    await sharp(input).webp({quality:86}).toFile(path.join(root,image));
  }
  const models = path.join(root,"assets","models");
  fs.mkdirSync(path.join(models,"packed"),{recursive:true});
  for (const name of fs.readdirSync(models).filter(name=>name.endsWith(".glb"))) {
    // Keep material and node names used by the flower colour picker.
    execFileSync(process.execPath,[pack,"-i",path.join(models,name),"-o",path.join(models,"packed",name),
      "-kn","-km","-ke","-noq","-c"],{stdio:"inherit"});
  }
}

build().catch(error=>{console.error(error);process.exitCode=1;});
