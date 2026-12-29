/**
 * Portal router + reverse proxy for learningisfun.
 *
 * `/` and the portal's own static files are served from assets.
 * /whereami, /dog, /cat, /bird, /fish and /3dspelling are reverse-proxied to the
 * existing game Workers. The path prefix is stripped before forwarding, and
 * root-absolute URLs in HTML, CSS, JS, JSON and redirects are rewritten so
 * assets and /api calls stay under the game prefix.
 *
 * The existing workers.dev deployments are not modified.
 */

const GAMES = {
  whereami: { slug: "whereami", origin: "https://whereami.chanplanet.workers.dev", binding: "GAME_WHEREAMI" },
  dog: { slug: "dog", origin: "https://dog.chanplanet.workers.dev", binding: "GAME_DOG" },
  cat: { slug: "cat", origin: "https://cat.chanplanet.workers.dev", binding: "GAME_CAT" },
  bird: { slug: "bird", origin: "https://bird.chanplanet.workers.dev", binding: "GAME_BIRD" },
  fish: { slug: "fish", origin: "https://fish.chanplanet.workers.dev", binding: "GAME_FISH" },
  "3dspelling": { slug: "3dspelling", origin: "https://3dspelling.chanplanet.workers.dev", binding: "GAME_3DSPELLING" },
};

const PUBLIC_ORIGIN = "https://learningisfun.net";

function matchGame(pathname) {
  const slug = pathname.split("/").filter(Boolean)[0];
  if (!slug || !Object.prototype.hasOwnProperty.call(GAMES, slug)) return null;
  if (pathname !== "/" + slug && !pathname.startsWith("/" + slug + "/")) return null;
  return GAMES[slug];
}

function escapeRe(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** Rewrite root-absolute references in text bodies. */
function rewriteText(text, game, kind) {
  const p = "/" + game.slug;
  let out = text;

  // Share links / public site references -> learningisfun.net path URL.
  out = out.split(game.origin).join(PUBLIC_ORIGIN + p);
  out = out.split(game.origin.replace("https://", "")).join("learningisfun.net" + p);

  if (kind === "html") {
    // Attribute values that start with a single slash.
    out = out.replace(/(\s(?:src|href|action|poster|data-src|content)\s*=\s*)(["'])\/(?!\/)/gi, `$1$2${p}/`);
    out = out.replace(/(\ssrcset\s*=\s*)(["'])([^"']*)\2/gi, (m, a, q, v) =>
      a + q + v.replace(/(^|,\s*)\/(?!\/)/g, `$1${p}/`) + q,
    );
    out = out.replace(/url\(\s*(["']?)\/(?!\/)/gi, `url($1${p}/`);
  } else if (kind === "css") {
    out = out.replace(/url\(\s*(["']?)\/(?!\/)/gi, `url($1${p}/`);
    out = out.replace(/(@import\s+)(["'])\/(?!\/)/gi, `$1$2${p}/`);
  } else if (kind === "js") {
    // String literals that are root-absolute app paths.
    out = out.replace(/(["'`])\/(api|assets|css|audio|favicon|apple-touch-icon|img|images|fonts|manifest|site\.webmanifest)(?=[/"'`?#$])/g, `$1${p}/$2`);
    // Vite modulepreload helper: function(r){return"/"+r}
    out = out.replace(/function\((\w+)\)\{return"\/"\+\1\}/g, `function($1){return"${p}/"+$1}`);
    out = out.replace(/function\((\w+)\)\{return'\/'\+\1\}/g, `function($1){return'${p}/'+$1}`);
  } else if (kind === "json") {
    out = out.replace(/"\/(api|assets|css|audio)\//g, `"${p}/$1/`);
  }
  return out;
}

function shim(game) {
  const p = "/" + game.slug;
  // Runtime safety net for URLs built at runtime (e.g. "/" + name) and
  // assigned to element properties or passed to fetch/Audio/XHR.
  return `<script>(function(){var P=${JSON.stringify(p)};function under(path){return path===P||path.indexOf(P+"/")===0;}
// Third-party tags (e.g. the Cloudflare Web Analytics beacon that the
// learningisfun.net zone injects) can be blocked by phone content blockers.
// The games' own boot watchdogs treat ANY failed <script>/<link> as a fatal
// load error, so hide failures of resources that are not part of the game.
window.addEventListener('error',function(e){try{var t=e.target;if(!t||t===window||!t.tagName)return;var tag=t.tagName;if(tag!=='SCRIPT'&&tag!=='LINK')return;var src=t.getAttribute('src')||t.getAttribute('href')||'';if(!src)return;var a=new URL(src,document.baseURI||location.href);if(a.origin!==location.origin){e.stopImmediatePropagation();}}catch(x){}},true);
function fix(u){try{if(typeof u!=="string"&&!(u instanceof URL))return u;var s=String(u);if(!s||s.charAt(0)==="#"||/^(data|blob|javascript|mailto|tel):/i.test(s))return u;
if(s.charAt(0)==="/"&&s.charAt(1)!=="/"){return under(s)?u:P+s;}
if(/^(https?:)?\\/\\//i.test(s)){var a=new URL(s,location.href);if(a.origin===location.origin&&!under(a.pathname)){a.pathname=P+a.pathname;return a.href;}}
}catch(e){}return u;}
var of=window.fetch;if(of){window.fetch=function(i,n){try{if(typeof i==="string"||i instanceof URL){i=fix(i);}else if(i instanceof Request){var f=fix(i.url);if(f!==i.url)i=new Request(f,i);}}catch(e){}return of.call(this,i,n);};}
var oo=XMLHttpRequest.prototype.open;XMLHttpRequest.prototype.open=function(){if(arguments.length>1)arguments[1]=fix(arguments[1]);return oo.apply(this,arguments);};
if(navigator.sendBeacon){var ob=navigator.sendBeacon.bind(navigator);navigator.sendBeacon=function(u,d){return ob(fix(u),d);};}
function patchProp(proto,prop){if(!proto)return;var d=Object.getOwnPropertyDescriptor(proto,prop);if(!d||!d.set)return;Object.defineProperty(proto,prop,{configurable:true,enumerable:d.enumerable,get:d.get,set:function(v){d.set.call(this,fix(v));}});}
patchProp(window.HTMLImageElement&&HTMLImageElement.prototype,"src");
patchProp(window.HTMLScriptElement&&HTMLScriptElement.prototype,"src");
patchProp(window.HTMLLinkElement&&HTMLLinkElement.prototype,"href");
patchProp(window.HTMLMediaElement&&HTMLMediaElement.prototype,"src");
patchProp(window.HTMLSourceElement&&HTMLSourceElement.prototype,"src");
patchProp(window.HTMLIFrameElement&&HTMLIFrameElement.prototype,"src");
var osa=Element.prototype.setAttribute;Element.prototype.setAttribute=function(n,v){var l=String(n).toLowerCase();if((l==="src"||l==="href"||l==="poster")&&(this instanceof HTMLImageElement||this instanceof HTMLScriptElement||this instanceof HTMLLinkElement||this instanceof HTMLMediaElement||this instanceof HTMLSourceElement)){v=fix(v);}return osa.call(this,n,v);};
if(window.Audio){var OA=window.Audio;var NA=function(s){return arguments.length?new OA(fix(s)):new OA();};NA.prototype=OA.prototype;window.Audio=NA;}
})();</script>`;
}

function rewriteLocation(value, game, requestUrl) {
  const p = "/" + game.slug;
  try {
    const loc = new URL(value, game.origin + "/");
    const upstream = new URL(game.origin);
    if (loc.origin === upstream.origin) {
      if (!(loc.pathname === p || loc.pathname.startsWith(p + "/"))) loc.pathname = p + loc.pathname;
      return requestUrl.origin + loc.pathname + loc.search + loc.hash;
    }
  } catch {}
  return value;
}

async function proxyGame(request, game, env) {
  const url = new URL(request.url);
  const p = "/" + game.slug;
  const rest = url.pathname.slice(p.length) || "/";
  const target = new URL(rest + url.search, game.origin);

  const headers = new Headers(request.headers);
  headers.delete("accept-encoding");
  headers.set("accept-encoding", "identity");
  headers.delete("host");
  headers.set("x-forwarded-host", url.host);
  headers.set("x-forwarded-prefix", p);

  const init = {
    method: request.method,
    headers,
    redirect: "manual",
  };
  if (request.method !== "GET" && request.method !== "HEAD") init.body = request.body;

  // Prefer a service binding: Worker-to-Worker fetches between workers.dev
  // hostnames on the same account return 404, so the workers.dev copy of the
  // portal needs the binding. Fall back to public fetch if it is missing.
  const svc = env && game.binding ? env[game.binding] : null;
  const upstream = svc
    ? await svc.fetch(new Request(target.toString(), init))
    : await fetch(target.toString(), init);
  const respHeaders = new Headers(upstream.headers);
  respHeaders.delete("content-encoding");
  respHeaders.delete("content-length");
  respHeaders.delete("content-security-policy");

  const location = respHeaders.get("location");
  if (location) respHeaders.set("location", rewriteLocation(location, game, url));

  const type = (respHeaders.get("content-type") || "").toLowerCase();
  let kind = null;
  if (type.includes("text/html")) kind = "html";
  else if (type.includes("text/css")) kind = "css";
  else if (type.includes("javascript") || type.includes("ecmascript")) kind = "js";
  else if (type.includes("application/json") || type.includes("manifest")) kind = "json";

  if (!kind || request.method === "HEAD" || upstream.status === 304) {
    return new Response(upstream.body, { status: upstream.status, statusText: upstream.statusText, headers: respHeaders });
  }

  let text = rewriteText(await upstream.text(), game, kind);
  if (kind === "html") {
    const tag = '<base href="/' + game.slug + '/">' + shim(game);
    if (/<head[^>]*>/i.test(text)) text = text.replace(/<head[^>]*>/i, (m) => m + tag);
    else text = tag + text;
  }
  return new Response(text, { status: upstream.status, statusText: upstream.statusText, headers: respHeaders });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const game = matchGame(url.pathname);
    if (game) {
      return proxyGame(request, game, env);
    }
    return env.ASSETS.fetch(request);
  },
};
