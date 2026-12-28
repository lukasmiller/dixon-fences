// Validate CMS content and produce responsive WebP files before Eleventy renders.
// Source photographs remain in Git, but only processed copies are published.
const fs = require('node:fs/promises');
const path = require('node:path');
const crypto = require('node:crypto');
const sharp = require('sharp');
const root = path.resolve(__dirname, '..');
const source = path.join(root, 'src');
const cache = path.join(root, '.cache', 'media');
const read = async file => JSON.parse(await fs.readFile(path.join(source, file), 'utf8'));
const text = (value, label) => {
  if (typeof value !== 'string' || !value.trim()) throw Error(label + ' must contain text.');
  return value.trim();
};
const list = (value, label) => {
  if (!Array.isArray(value)) throw Error(label + ' must be a list.');
  return value;
};
const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const maxBytes = 25 * 1024 * 1024;
const allowedPath = /^\/assets\/img\/projects\/(?:[a-zA-Z0-9_-]+\/)*[a-zA-Z0-9_.-]+\.(?:jpe?g|png|webp|avif)$/i;
let pending;
function reset() { pending = undefined; }
async function prepare() {
  if (pending) return pending;
  pending = (async () => {
    const [site, homepage, about, materialsRaw, faqs, services, testimonials] = await Promise.all(
      ['site','homepage','about','materials','faqs','services','testimonials'].map(n => read('_data/'+n+'.json'))
    );
    for (const field of ['name','shortName','email','location','serviceArea','serviceAreaDetail','description','homeTitle','hours','estimatePolicy']) text(site[field], 'Business: '+field);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(site.email)) throw Error('Business email is invalid.');
    if (site.phone && !/^\+[1-9][0-9]{7,14}$/.test(site.phone)) throw Error('Phone must be in international format, e.g. +14482404170.');
    if (site.url) {const u = new URL(site.url); if (u.protocol !== 'https:' || u.username || u.password || u.pathname !== '/' || u.search || u.hash) throw Error('Website URL must be an HTTPS origin, with no paths.');}
    if (site.facebook) {const u = new URL(site.facebook); if (u.protocol !== 'https:' || !['facebook.com','www.facebook.com','m.facebook.com'].includes(u.hostname)) throw Error('Facebook must be an HTTPS Facebook URL.');}
    for (const k of ['heroHeading','heroAccent','heroCopy','servicesIntro','projectsIntro','aboutHeading','processIntro']) text(homepage[k],'Homepage: '+k);
    for (const k of ['title','intro','heading']) text(about[k],'About: '+k);
    for (const item of list(homepage.aboutParagraphs,'Homepage about paragraphs')) text(item,'Homepage paragraph');
    for (const item of list(about.paragraphs,'About paragraphs')) text(item,'About paragraph');
    for (const item of [...list(homepage.steps,'Process steps'),...list(about.values,'About values')]) {text(item.title,'Section item title');text(item.description,'Section item description');}
    for (const faq of list(faqs,'FAQs')) {text(faq.question,'FAQ question');text(faq.answer,'FAQ answer');}
    for (const review of list(testimonials,'Testimonials')) {text(review.name,'Review name');text(review.quote,'Review quote');}
    const serviceSlugs = new Set();
    for (const s of list(services,'Services')) {
      if (!slugPattern.test(s.slug) || serviceSlugs.has(s.slug)) throw Error('Invalid or duplicate service slug: '+s.slug);
      serviceSlugs.add(s.slug);
      for (const k of ['title','summary','detail','heading','estimatePrompt','icon']) text(s[k],s.slug+': '+k);
      if (!list(s.features,s.slug+' features').length) throw Error(s.slug+' needs at least one feature.');
      s.features.forEach(v=>text(v,s.slug+' feature'));
      for (const item of list(s.sections||[],s.slug+' additional sections')) {
        text(item.heading,s.slug+' section heading');
        text(item.body,s.slug+' section text');
      }
    }
    await fs.mkdir(cache,{recursive:true});
    const images = new Map();
    async function image(src, alt, caption) {
      text(src,'Photo path'); text(alt,'Photo description');
      if (!allowedPath.test(src)) throw Error('Only project photos under /assets/img/projects/ are allowed: '+src);
      const file = path.resolve(source, src.slice(1));
      const stat = await fs.stat(file);
      if (stat.size>maxBytes || !stat.isFile()) throw Error('Photo exceeds the 25 MB limit or is not a file: '+src);
      if (!images.has(src)) {
        const bytes = await fs.readFile(file);
        const hash = crypto.createHash('sha256').update('dixon-v3-media-2').update(bytes).digest('hex').slice(0,24);
        const opts = {limitInputPixels: 60000000, failOn:'error'};
        const meta = await sharp(bytes,opts).metadata();
        if (!['jpeg','png','webp','avif','heif'].includes(meta.format) || (meta.pages||1)>1 || !meta.width || !meta.height) throw Error('Unsupported photo: '+src);
        const build = async size => {
          const name = hash+'-'+size+'.webp';
          const dest = path.join(cache,name);
          try { await fs.access(dest); } catch {
            await sharp(bytes,opts).autoOrient().resize({width:size,height:size,fit:'inside',withoutEnlargement:true}).webp({quality:size<=768?68:72,effort:5}).toFile(dest);
          }
          const m = await sharp(dest).metadata();
          return {url:'/assets/img/optimized/'+name,width:m.width,height:m.height};
        };
        const variants=[];
        for (const size of [480,768,1200,1800]) variants.push(await build(size));
        const full=variants[3], thumb=variants[1];
        const candidates=[...new Map(variants.map(v=>[v.width,v])).values()].sort((a,b)=>a.width-b.width);
        images.set(src,{src:full.url,thumb:thumb.url,width:full.width,height:full.height,thumbWidth:thumb.width,thumbHeight:thumb.height,variants,srcset:candidates.map(v=>v.url+' '+v.width+'w').join(', ')});
      }
      return {...images.get(src),alt:alt.trim(),caption:caption?.trim()||alt.trim()};
    }
    const entries = (await fs.readdir(path.join(source,'content/projects'))).filter(f=>f.endsWith('.json')).sort();
    const projects=[];
    for (const file of entries) {
      const slug=file.slice(0,-5);
      if (!slugPattern.test(slug)) throw Error('Invalid project filename: '+file);
      const p=await read('content/projects/'+file);
      if (p.published===false) continue;
      for (const field of ['title','type','location','summary','intro','body']) text(p[field],slug+': '+field);
      const rawPhotos=list(p.photos,slug+' photos');
      if (!rawPhotos.length || rawPhotos.length>20) throw Error(slug+' needs 1–20 photos.');
      const photos=[];
      for (const ph of rawPhotos) photos.push(await image(ph.image,ph.alt,ph.caption));
      const highlights=list(p.highlights||[],slug+' highlights');
      const specs=list(p.specs||[],slug+' specs');
      highlights.forEach(v=>text(v,slug+' highlight'));
      specs.forEach(v=>{text(v.label,slug+' specification label');text(v.value,slug+' specification value');});
      projects.push({...p,slug,photos,highlights,specs});
    }
    projects.sort((a,b)=>(Number(a.order)||1000)-(Number(b.order)||1000)||a.slug.localeCompare(b.slug));
    const coreSlugs = ['fence-installation','fence-replacement','fence-repair','fence-removal'];
    const coreServices = services.filter(s=>coreSlugs.includes(s.slug));
    const specialtyServices = services.filter(s=>!coreSlugs.includes(s.slug));
    const relatedProjects = Object.fromEntries(services.map(s=>[s.slug,[]]));
    for (const project of projects) {
      const type=project.type.toLowerCase();
      const slugs=['fence-installation'];
      if (type.includes('wood')) slugs.push('wood-fencing');
      if (type.includes('privacy')) slugs.push('privacy-fencing');
      if (type.includes('aluminum')) slugs.push('aluminum-fencing');
      if (type.includes('vinyl')) slugs.push('vinyl-fencing');
      if (type.includes('chain link')) slugs.push('chain-link-fencing');
      if (/\bgate\b/i.test(project.title)) slugs.push('custom-gates');
      project.relatedServices=services.filter(s=>slugs.includes(s.slug));
      for (const service of project.relatedServices) relatedProjects[service.slug].push(project);
    }
    const bySlug = new Map(projects.map(p=>[p.slug,p]));
    const featured = [...new Set(list(homepage.featuredProjects||[],'Featured projects'))].filter(slug=>bySlug.has(slug)).map(slug=>bySlug.get(slug));
    for (const p of projects) if (featured.length<3 && !featured.includes(p)) featured.push(p);
    const hero=await image(homepage.heroImage,homepage.heroImageAlt);
    const homeAbout=await image(homepage.aboutImage,homepage.aboutImageAlt);
    const aboutPhoto=await image(about.photo,about.photoAlt);
    const materials=[];
    for (const m of list(materialsRaw,'Materials')) {
      text(m.name,'Material name');text(m.description,'Material description');
      materials.push({...m,photo:m.photo?await image(m.photo,m.photoAlt||m.name):null,project:bySlug.has(m.project)?m.project:null});
    }
    // The cache contains only generated media. Drop obsolete copies before deployment.
    const used=new Set([...images.values()].flatMap(i=>i.variants.map(v=>path.basename(v.url))));
    // Keep the original logo as a source; deliver appropriately sized transparent WebP variants.
    const logoBytes=await fs.readFile(path.join(source,'assets/img/header-logo.webp'));
    const logoHash=crypto.createHash('sha256').update('logo-v1').update(logoBytes).digest('hex').slice(0,24);
    const logoVariants=[];
    for (const width of [240,480]) {
      const name=logoHash+'-'+width+'.webp', dest=path.join(cache,name);
      try { await fs.access(dest); } catch {
        await sharp(logoBytes).resize({width,withoutEnlargement:true}).webp({quality:76,effort:5}).toFile(dest);
      }
      used.add(name);
      logoVariants.push({url:'/assets/img/optimized/'+name,width});
    }
    const logo={src:logoVariants[0].url,srcset:logoVariants.map(v=>v.url+' '+v.width+'w').join(', ')};
    for (const f of await fs.readdir(cache)) if (!used.has(f)) await fs.rm(path.join(cache,f),{force:true});
    return {projects,featured:featured.slice(0,3),hero,homeAbout,aboutPhoto,materials,logo,coreServices,specialtyServices,relatedProjects};
  })();
  return pending;
}
module.exports={prepare,reset};
