//! A página que o celular abre pelo QR code (B.11 phone, DECISÃO D23):
//! porte fiel de `desk/phone-page.cjs` + `phone-look.cjs` + `phone-cast.cjs`
//! da 1.5.3, montada em memória a cada pedido. Os bytes embutidos (fontes,
//! `style.css`, `motion.css`, `trio.css`, `phone-page.css` e os catálogos)
//! são os do `casca-real/` byte-fiel via `include_str!`/`include_bytes!` —
//! o renderer não muda; só o servidor que os serve é outro processo.

use std::collections::HashMap;
use std::sync::OnceLock;

const STYLE_CSS: &str = include_str!("../../../casca-real/style.css");
const MOTION_CSS: &str = include_str!("../../../casca-real/src/motion.css");
const TRIO_CSS: &str = include_str!("../../../casca-real/src/mascote/trio.css");
const PAGE_CSS: &str = include_str!("../../../casca-real/src/phone/phone-page.css");
const LOCALE_PT: &str = include_str!("../../../casca-real/src/locales/pt-BR.json");
const LOCALE_EN: &str = include_str!("../../../casca-real/src/locales/en.json");
const FONTE_REGULAR: &[u8] = include_bytes!("../../../casca-real/src/fonts/phone/IBMPlexSans-Regular.woff2");
const FONTE_SEMIBOLD: &[u8] = include_bytes!("../../../casca-real/src/fonts/phone/IBMPlexSans-SemiBold.woff2");
const FONTE_STIX: &[u8] = include_bytes!("../../../casca-real/src/fonts/phone/STIXTwoText.woff2");
/// `AMBAR` de `src/mascote/trio-art.mjs:19` (o mesmo valor que o `phone-cast.cjs` lê).
const AMBAR: &str = "#e8862a";
/// O `path` da integral a pincel (transcrito de `phone-page.cjs:30`).
const INTEGRAL_PATH: &str = r#"M 800.500 166.419 C 799.950 166.646, 795.232 168.019, 790.016 169.470 C 744.006 182.270, 703.646 214.434, 675.789 260.500 C 658.982 288.293, 644.491 321.376, 635.433 352.636 C 629.407 373.430, 625.123 389.837, 624.502 394.500 C 622.644 408.446, 620.640 417.915, 618.439 423.145 C 617.097 426.332, 615.993 430.866, 615.984 433.220 C 615.976 435.574, 615.065 441.775, 613.961 447 C 612.857 452.225, 610.610 464.375, 608.968 474 C 607.326 483.625, 605.086 495.527, 603.991 500.449 C 602.896 505.371, 601.995 511.446, 601.988 513.949 C 601.982 516.452, 601.090 522.100, 600.006 526.500 C 598.201 533.826, 596.857 542.368, 592.372 575 C 591.503 581.325, 590.160 589.055, 589.388 592.177 C 588.615 595.300, 587.744 600.475, 587.453 603.677 C 586.597 613.084, 584.963 625.685, 583.001 638 C 581.993 644.325, 580.419 657.375, 579.503 667 C 578.586 676.625, 577.263 687.512, 576.561 691.192 C 575.859 694.873, 575.199 701.418, 575.095 705.736 C 574.991 710.054, 574.719 715.367, 574.490 717.543 C 574.262 719.719, 573.407 727.800, 572.592 735.500 C 571.776 743.200, 570.605 757.150, 569.991 766.500 C 569.376 775.850, 568.203 788.216, 567.384 793.980 C 565.715 805.734, 562.929 833.352, 562.491 842.500 C 560.072 892.946, 536.484 966.120, 510.962 1002.344 C 500.851 1016.695, 485.487 1031.601, 473.973 1038.229 C 451.408 1051.220, 420.902 1049.709, 407.010 1034.912 C 397.581 1024.869, 396.778 1014.630, 404.025 996.880 C 411.081 979.602, 411.240 979.012, 410.705 972.130 C 410.086 964.144, 408.620 962.118, 398.156 954.778 C 385.715 946.051, 378.291 944.612, 362 947.772 C 353.362 949.447, 345.156 956.040, 337.398 967.538 C 329.878 978.683, 330.006 1004.267, 337.658 1019.754 C 351.301 1047.365, 377.906 1069.204, 405.254 1075.239 C 418.021 1078.056, 442.837 1078.201, 458 1075.546 C 508.291 1066.740, 554.660 1028.375, 596.444 961 C 599.684 955.775, 603.123 950.600, 604.085 949.500 C 606.378 946.880, 632.311 894.796, 634.429 888.558 C 635.788 884.554, 642.575 868.145, 646.034 860.500 C 647.252 857.807, 655.859 831.673, 661.020 815 C 663.318 807.575, 666.091 799.025, 667.182 796 C 668.855 791.361, 674.078 770.044, 679.554 745.500 C 680.291 742.200, 681.840 736.575, 682.998 733 C 684.155 729.425, 686.624 715.873, 688.484 702.884 C 690.344 689.896, 692.557 676.846, 693.401 673.884 C 694.246 670.923, 694.903 666.700, 694.863 664.500 C 694.762 659.057, 696.731 642.046, 698.451 633.500 C 699.226 629.650, 700.389 620.200, 701.036 612.500 C 702.258 597.945, 702.695 593.479, 705.342 568.500 C 707.366 549.392, 708.668 532.012, 710.495 499.691 C 711.298 485.497, 712.194 473.495, 712.487 473.021 C 712.780 472.547, 713.231 461.210, 713.490 447.829 C 714.967 371.274, 721.307 306.129, 729.882 279.392 C 748.666 220.824, 788.369 186.454, 826.781 195.511 C 847.859 200.480, 854.550 213.255, 849.129 238.177 C 844.843 257.882, 851.100 269.391, 870.102 276.754 C 879.686 280.467, 881.917 280.630, 892.127 278.363 C 913.624 273.589, 922.505 258.896, 917.509 236.371 C 914.826 224.275, 910.637 217.096, 896.404 200.207 C 884.567 186.162, 862.147 173.635, 840.500 168.972 C 832.265 167.198, 803.119 165.338, 800.500 166.419"#;
/* O corpo de `createPhotoUploader` (phone-upload.cjs:48-146) transcrito:
   na fiel ele entra na página pelo `toString()`; aqui como constante. */
const UPLOADER_JS: &str = r#"function createPhotoUploader({post, newController, setTimer, clearTimer, limits, on}) {
  const queue = [];
  let done = 0, total = 0, refusal = null, inFlight = null, running = null;

  /* Id do envio: o servidor guarda os aceitos e responde OK de novo em vez de
     emitir a foto duas vezes quando a fila refaz um POST que já chegou (#36).
     `crypto.randomUUID` não existe em página HTTP fora de contexto seguro; os
     bytes aleatórios do `getRandomValues` existem. */
  function newPhotoId() {
    const bytes = new Uint8Array(12);
    const source = typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function' ? crypto : null;
    if (source) source.getRandomValues(bytes);
    else for (let i = 0; i < bytes.length; i++) bytes[i] = Math.floor(Math.random() * 256);
    return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
  }

  const deadlineMs = (bytes) => Math.min(limits.cap, limits.base + limits.perMb * (bytes / 1048576));
  const endsQueue = (verdict) => verdict.status === 404 || verdict.reason === 'full';

  /* Só erro de rede ou prazo repete; resposta da Mesa, ok ou recusa, não.
     A tentativa repetida leva o mesmo `item.id` (o servidor não duplica a
     foto). `null` quando as duas tentativas falham. */
  async function deliver(item) {
    for (let attempt = 0; attempt < 2; attempt++) {
      const controller = newController();
      inFlight = controller;
      const timer = setTimer(() => controller.abort(), deadlineMs(item.file.size));
      try {
        return await post(item.file, controller.signal, item.id);
      } catch {
        /* rede caiu ou o prazo venceu: a próxima volta tenta de novo */
      } finally {
        clearTimer(timer);
        if (inFlight === controller) inFlight = null;
      }
    }
    return null;
  }

  async function sendQueue() {
    while (queue.length) {
      const item = queue[0];
      on.phase('sending', {done, total, verdict: null});
      const verdict = await deliver(item);
      if (!verdict) {
        on.phase('offline', {done, total, verdict: null});
        return;
      }
      queue.shift();
      if (verdict.ok) {
        done += 1;
        on.sent(item, done, total);
        continue;
      }
      refusal = verdict;
      on.dropped(item);
      if (endsQueue(verdict)) {
        while (queue.length) on.dropped(queue.shift());
      }
    }
    if (total) on.phase(refusal ? 'refused' : 'sent', {done, total, verdict: refusal});
    done = 0;
    total = 0;
    refusal = null;
  }

  /* O `await` faz o `finally` rodar depois de `running` receber a promessa, até
     quando a fila já estava vazia; assim `busy` nunca fica preso em `true`. */
  async function loop() {
    try {
      await sendQueue();
    } finally {
      running = null;
    }
  }

  function drain() {
    if (!running) running = loop();
    return running;
  }

  return {
    enqueue(files) {
      total += files.length;
      for (const file of files) {
        const item = {id: newPhotoId(), file};
        queue.push(item);
        on.added(item);
      }
      return drain();
    },
    resume: () => drain(),
    wake() {
      if (inFlight) inFlight.abort();
      return drain();
    },
    busy: () => running !== null,
  };
}"#;
/* O `SCRIPT` de `phone-page.cjs:88-144`, com `__UPLOADER__` e
   `__LIMITS_JSON__` no lugar das interpolações fiéis. */
const SCRIPT_JS: &str = r#"
const texts=JSON.parse(document.getElementById('texts').textContent);
const $=id=>document.getElementById(id);
const main=document.querySelector('main'),status=$('status'),ready=$('ready'),progress=$('progress'),fillBar=$('bar-fill'),sent=$('sent'),doneMark=$('done-mark').content;
for(const el of document.querySelectorAll('[data-style]'))for(const rule of el.dataset.style.split(';')){const at=rule.indexOf(':');if(at>0)el.style.setProperty(rule.slice(0,at).trim(),rule.slice(at+1).trim());}
let sentCount=0;
const thumbs=new Map();
const fill=(s,v)=>s.replace(/\\{(\\w+)\\}/g,(m,k)=>k in v?v[k]:m);
const failure={404:texts.gone,413:texts.tooBig,415:texts.wrongType};
function setState(state){
 main.dataset.state=state;
 const more=state!=='start';
 $('camera-text').textContent=more?texts.more:texts.camera;
 $('gallery-text').textContent=more?texts.moreGallery:texts.gallery;
}
function showProgress(text,done,total,{bad=false,busy=false}={}){
 status.textContent=text;status.classList.toggle('bad',bad);progress.classList.toggle('busy',busy);
 ready.textContent=busy&&done?fill(done===1?texts.readyOne:texts.readyOther,{count:done}):'';
 fillBar.style.setProperty('--done',String(total?done/total:0));
}
function verdictText(verdict){return verdict.reason==='full'?texts.full:(failure[verdict.status]||texts.network);}
function addThumb(item){
 const thumb=document.createElement('figure');thumb.className='thumb pending';
 const img=document.createElement('img');img.alt='';img.src=URL.createObjectURL(item.file);
 const mark=document.createElement('span');mark.className='done';mark.append(doneMark.cloneNode(true));
 thumb.append(img,mark);sent.append(thumb);
 thumbs.set(item,thumb);
}
function dropThumb(item){
 const thumb=thumbs.get(item);thumbs.delete(item);
 URL.revokeObjectURL(thumb.querySelector('img').src);thumb.remove();
 if(!document.querySelector('#sent .thumb:not(.pending)'))document.querySelector('.sent-title').hidden=true;
}
function markSent(item,done,total){
 const thumb=thumbs.get(item);thumb.classList.remove('pending');thumb.querySelector('img').alt=fill(texts.sentAlt,{n:sentCount+=1});
 document.querySelector('.sent-title').hidden=false;
}
function showPhase(name,{done,total,verdict}){
 if(name==='offline'){progress.classList.remove('busy');setState('offline');return;}
 if(name==='refused'){showProgress(verdictText(verdict),done,total,{bad:true});return;}
 if(name==='sending'){setState('sending');showProgress(fill(texts.sending,{n:done+1,total}),done,total,{busy:true});return;}
 showProgress(fill(texts.sent,{n:done,total}),done,total);
}
const uploader=(__UPLOADER__)({
 post:(file,signal,id)=>fetch(location.pathname.replace(/\\/$/,'')+'/photo',{method:'POST',body:file,headers:{'Content-Type':file.type||'application/octet-stream','X-Mesa-Photo-Id':id},signal}).then(async(reply)=>({ok:reply.ok,status:reply.status,reason:reply.ok?'':(await reply.json().catch(()=>({}))).reason})),
 newController:()=>new AbortController(),
 setTimer:(run,ms)=>setTimeout(run,ms),
 clearTimer:(id)=>clearTimeout(id),
 limits:__LIMITS_JSON__,
 on:{added:addThumb,sent:markSent,dropped:dropThumb,phase:showPhase},
});
for(const input of document.querySelectorAll('input[type=file]'))input.addEventListener('change',()=>{const files=[...input.files];input.value='';uploader.enqueue(files);});
$('retry').addEventListener('click',()=>uploader.resume());
/* Voltar à página (desbloqueou, ou o navegador restaurou a aba): o envio que ficou no ar aborta e refaz; a fila parada retoma. */
document.addEventListener('visibilitychange',()=>{if(!document.hidden)uploader.wake();});
addEventListener('pageshow',()=>uploader.wake());
"#;
/* `JSON.stringify(UPLOAD_LIMITS)` de `phone-upload.cjs:19`. */
const LIMITS_JSON: &str = "{\"base\":20000,\"perMb\":1000,\"cap\":60000}";

fn font_css() -> &'static str {
    static CSS: OnceLock<String> = OnceLock::new();
    CSS.get_or_init(|| {
        let face = |family: &str, weight: u32, bytes: &[u8]| {
            format!(
                "@font-face{{font-family:\"{family}\";font-style:normal;font-weight:{weight};src:url(data:font/woff2;base64,{}) format(\"woff2\");font-display:swap}}",
                crate::base64_codificar(bytes)
            )
        };
        format!(
            "{}{}{}",
            face("IBM Plex Sans", 400, FONTE_REGULAR),
            face("IBM Plex Sans", 600, FONTE_SEMIBOLD),
            face("STIX Two Text", 400, FONTE_STIX)
        )
    })
}

pub fn escape_html(value: &str) -> String {
    let mut out = String::with_capacity(value.len());
    for c in value.chars() {
        match c {
            '&' => out.push_str("&amp;"),
            '<' => out.push_str("&lt;"),
            '>' => out.push_str("&gt;"),
            '"' => out.push_str("&quot;"),
            '\'' => out.push_str("&#39;"),
            _ => out.push(c),
        }
    }
    out
}

/* ---------- catálogo: os textos da página no idioma da Mesa ---------- */

fn catalogo(lang: &str) -> &'static serde_json::Value {
    static PT: OnceLock<serde_json::Value> = OnceLock::new();
    static EN: OnceLock<serde_json::Value> = OnceLock::new();
    let slot = if lang == "en" { &EN } else { &PT };
    slot.get_or_init(|| {
        let texto = if lang == "en" { LOCALE_EN } else { LOCALE_PT };
        serde_json::from_str(texto).expect("catálogo de locale embutido é JSON válido")
    })
}

/// Texto do catálogo; chave ausente devolve a chave (como o `t` fiel sem
/// correspondência) — todas as `phone.page.*` existem nos dois catálogos.
pub fn texto(lang: &str, chave: &str) -> String {
    match catalogo(lang).get(chave) {
        Some(serde_json::Value::String(s)) => s.clone(),
        _ => chave.to_string(),
    }
}

/// Texto com `{nome}` substituído (uma vez por par, como o `t` fiel).
pub fn texto_com(lang: &str, chave: &str, args: &[(&str, &str)]) -> String {
    let mut out = texto(lang, chave);
    for (nome, valor) in args {
        out = out.replace(&format!("{{{nome}}}"), valor);
    }
    out
}

/// As frases que o script da página troca na hora (`pageTexts` fiel): os
/// nomes entre chaves ficam literais para o JS do celular preencher.
/// O `<` vira `<` escapado, como na fiel (`\\u003c` no JSON embutido).
fn textos_json(lang: &str, max_mb: u64) -> String {
    let mb = max_mb.to_string();
    let pares: [(&str, String); 14] = [
        ("sending", texto_com(lang, "phone.page.sending", &[("n", "{n}"), ("total", "{total}")])),
        ("sent", texto_com(lang, "phone.page.sent", &[("n", "{n}"), ("total", "{total}")])),
        ("readyOne", texto_com(lang, "phone.page.ready.one", &[("count", "{count}")])),
        ("readyOther", texto_com(lang, "phone.page.ready.other", &[("count", "{count}")])),
        ("camera", texto(lang, "phone.page.camera")),
        ("gallery", texto(lang, "phone.page.gallery")),
        ("more", texto(lang, "phone.page.more")),
        ("moreGallery", texto(lang, "phone.page.moreGallery")),
        ("gone", texto(lang, "phone.page.gone")),
        ("tooBig", texto_com(lang, "phone.page.tooBig", &[("mb", &mb)])),
        ("wrongType", texto(lang, "phone.page.wrongType")),
        ("full", texto(lang, "phone.page.full")),
        ("network", texto(lang, "phone.page.network")),
        ("sentAlt", texto_com(lang, "phone.page.sentAlt", &[("n", "{n}")])),
    ];
    let mut mapa = serde_json::Map::new();
    for (nome, valor) in pares {
        mapa.insert(nome.to_string(), serde_json::Value::String(valor));
    }
    serde_json::Value::Object(mapa).to_string().replace('<', "\\u003c")
}

/* ---------- look: as cores da Mesa na página (phone-look.cjs fiel) ---------- */

const BASE_TOKENS: [(&str, &str); 5] = [
    ("bg", "bg"),
    ("card", "surface"),
    ("fg", "fg"),
    ("muted", "muted"),
    ("line", "border"),
];
const ACENTOS: [&str; 2] = ["graphite", "violet"];
const TRIO_PARTS: [&str; 5] = ["corpo", "claro", "membro", "sinal", "tinta"];
const BAD: (&str, &str) = ("#bd1c67", "#e78eaa"); // (light, dark) do mock P1

/// Lê do `style.css` os tons claro/escuro de cada `--nome:light-dark(a,b)`
/// (o `readPalette` fiel; o primeiro com o mesmo nome vence).
pub fn ler_paleta(css: &str) -> HashMap<String, (String, String)> {
    let mut out: HashMap<String, (String, String)> = HashMap::new();
    let bytes = css.as_bytes();
    let mut i = 0usize;
    while i + 1 < bytes.len() {
        if bytes[i] != b'-' || bytes[i + 1] != b'-' {
            i += 1;
            continue;
        }
        let inicio_nome = i + 2;
        let mut j = inicio_nome;
        while j < bytes.len() && (bytes[j].is_ascii_alphanumeric() || bytes[j] == b'_' || bytes[j] == b'-') {
            j += 1;
        }
        if css[j..].starts_with(":light-dark(") {
            let (arg1_opt, depois1) = ler_arg(css, j + ":light-dark(".len());
            if let Some(arg1) = arg1_opt {
                if bytes.get(depois1) == Some(&b',') {
                    let (arg2_opt, depois2) = ler_arg(css, depois1 + 1);
                    if let Some(arg2) = arg2_opt {
                        let nome = &css[inicio_nome..j];
                        out.entry(nome.to_string())
                            .or_insert_with(|| (arg1.trim().to_string(), arg2.trim().to_string()));
                        i = depois2;
                        continue;
                    }
                }
            }
        }
        i = j.max(i + 1);
    }
    out
}

/// Lê um argumento de `light-dark(...)` até a vírgula ou o `)` no nível 0
/// (um nível de parênteses dentro, como `var(--x)`), devolvendo o texto e
/// a posição do delimitador.
fn ler_arg(css: &str, start: usize) -> (Option<String>, usize) {
    let mut profundidade = 0i32;
    let mut i = start;
    for (offset, c) in css[start..].char_indices() {
        let at = start + offset;
        match c {
            '(' => profundidade += 1,
            ')' => {
                if profundidade == 0 {
                    return (Some(css[start..at].to_string()), at);
                }
                profundidade -= 1;
            }
            ',' if profundidade == 0 => {
                return (Some(css[start..at].to_string()), at);
            }
            _ => {}
        }
        i = at + c.len_utf8();
    }
    (None, i)
}

fn tone_vars(palette: &HashMap<String, (String, String)>, accent: &str, dark: bool) -> Result<String, String> {
    let id = if ACENTOS.contains(&accent) { accent } else { "graphite" };
    let tom = |par: &(String, String)| if dark { par.1.clone() } else { par.0.clone() };
    let fill = palette.get(&format!("acc-{id}")).ok_or_else(|| {
        format!(
            "style.css sem --acc-{id}: recebido {} tokens, esperado --acc-<acento>:light-dark(...)",
            palette.len()
        )
    })?;
    let mut vars: Vec<String> = BASE_TOKENS
        .iter()
        .map(|(name, token)| {
            let valor = palette.get(*token).map(|par| tom(par)).unwrap_or_default();
            format!("--{name}:{valor}")
        })
        .collect();
    let on_accent = if id == "graphite" && dark { "#161616" } else { "#ffffff" };
    let text = palette.get(&format!("acc-{id}-text")).unwrap_or(fill);
    vars.push(format!("--accent:{}", tom(fill)));
    vars.push(format!("--accent-text:{}", tom(text)));
    vars.push(format!("--on-accent:{on_accent}"));
    vars.push(format!("--bad:{}", if dark { BAD.1 } else { BAD.0 }));
    for part in TRIO_PARTS {
        let token = palette
            .get(&format!("trio-{id}-{part}"))
            .ok_or_else(|| {
                format!(
                    "style.css sem --trio-{id}-{part}: recebido {} tokens, esperado --trio-<acento>-<parte>:light-dark(...)",
                    palette.len()
                )
            })?;
        vars.push(format!("--trio-{part}:{}", tom(token)));
    }
    Ok(vars.join(";"))
}

/// CSS do `:root` da página para tema e acento da Mesa (`phoneLookCss` fiel).
/// Tema `light`/`dark` fixa o tom; o resto segue o celular (`auto`).
pub fn phone_look_css(theme: &str, accent: &str) -> Result<String, String> {
    let palette = ler_paleta(STYLE_CSS);
    if theme == "light" || theme == "dark" {
        let dark = theme == "dark";
        Ok(format!(
            ":root{{color-scheme:{theme};{}}}",
            tone_vars(&palette, accent, dark)?
        ))
    } else {
        Ok(format!(
            ":root{{color-scheme:light dark;{}}}@media (prefers-color-scheme:dark){{:root{{{}}}}}",
            tone_vars(&palette, accent, false)?,
            tone_vars(&palette, accent, true)?
        ))
    }
}

/* ---------- cast: movimento, trio e layout (phone-cast.cjs fiel) ---------- */

fn motion_tokens(style_css: &str) -> Result<String, String> {
    let mut found: Vec<String> = Vec::new();
    let mut resto = style_css;
    loop {
        let proximo = ["--t-", "--ease-"]
            .iter()
            .filter_map(|prefixo| resto.find(prefixo).map(|at| (at, *prefixo)))
            .min_by_key(|(at, _)| *at);
        let Some((at, prefixo)) = proximo else { break };
        let depois = &resto[at + prefixo.len()..];
        let Some(fim_nome) = depois
            .find(|c: char| !(c.is_ascii_alphanumeric() || c == '_' || c == '-'))
        else {
            break;
        };
        let ate_ponto = &depois[fim_nome..];
        let Some(fim) = ate_ponto.find(';') else { break };
        found.push(resto[at..at + prefixo.len() + fim_nome + fim + 1].to_string());
        resto = &ate_ponto[fim + 1..];
    }
    if found.is_empty() {
        return Err(
            "style.css sem tokens de movimento: esperado --t-fast:…; e --ease-out:…; no :root (#63)"
                .to_string(),
        );
    }
    Ok(found.concat())
}

fn reduced_motion_rule(motion_css: &str) -> Result<String, String> {
    const ABERTURA: &str = "@media (prefers-reduced-motion:reduce)";
    let Some(inicio) = motion_css.find(ABERTURA) else {
        return Err(
            "motion.css sem @media (prefers-reduced-motion:reduce){:root{…}}: a página do celular não teria como parar o trio"
                .to_string(),
        );
    };
    let mut profundidade = 0i32;
    for (offset, c) in motion_css[inicio..].char_indices() {
        match c {
            '{' => profundidade += 1,
            '}' => {
                profundidade -= 1;
                if profundidade == 0 {
                    let fim = inicio + offset + 1;
                    return Ok(motion_css[inicio..fim].to_string());
                }
            }
            _ => {}
        }
    }
    Err(
        "motion.css sem @media (prefers-reduced-motion:reduce){:root{…}}: a página do celular não teria como parar o trio"
            .to_string(),
    )
}

/// O CSS fixo da página: tokens de movimento, o âmbar, o trio e o layout.
pub fn phone_cast_css() -> Result<String, String> {
    Ok(format!(
        ":root{{{motion};--amber:{AMBAR}}}{reduced}\n{TRIO_CSS}\n{PAGE_CSS}",
        motion = motion_tokens(STYLE_CSS)?,
        reduced = reduced_motion_rule(MOTION_CSS)?
    ))
}

/* ---------- o HTML (phone-page.cjs fiel) ---------- */

const ICON_CAMERA: &str = "<svg class=\"icon\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" aria-hidden=\"true\"><path d=\"M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3z\"/><circle cx=\"12\" cy=\"13\" r=\"3.5\"/></svg>";
const ICON_GALLERY: &str = "<svg class=\"icon\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" aria-hidden=\"true\"><rect x=\"3\" y=\"3\" width=\"18\" height=\"18\" rx=\"2\"/><circle cx=\"9\" cy=\"9\" r=\"2\"/><path d=\"m21 15-3.1-3.1a2 2 0 0 0-2.8 0L6 21\"/></svg>";
const ICON_LOCK: &str = "<svg class=\"icon\" width=\"16\" height=\"16\" viewBox=\"0 0 24 24\" aria-hidden=\"true\"><rect x=\"4\" y=\"11\" width=\"16\" height=\"10\" rx=\"2\"/><path d=\"M8 11V7a4 4 0 0 1 8 0v4\"/></svg>";
const ICON_DONE: &str = "<svg class=\"icon\" width=\"12\" height=\"12\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#fff\" stroke-width=\"3.2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><path d=\"M5 12l5 5L20 7\"/></svg>";

fn brand_html() -> String {
    format!(
        "<div class=\"brand\"><svg class=\"mark\" viewBox=\"320 150 610 940\" aria-hidden=\"true\"><path fill=\"currentColor\" d=\"{INTEGRAL_PATH}\"/></svg><span class=\"wordmark\">Summa</span></div>"
    )
}

fn offline_html(lang: &str) -> String {
    format!(
        "<section class=\"offline\" role=\"alert\">\n<strong>{}</strong>\n<p>{}</p>\n<button id=\"retry\" class=\"btn primary\" type=\"button\">{}</button>\n</section>",
        escape_html(&texto(lang, "phone.page.network")),
        escape_html(&texto(lang, "phone.page.networkHelp")),
        escape_html(&texto(lang, "phone.page.retry"))
    )
}

fn actions_html(lang: &str) -> String {
    format!(
        "<div class=\"actions\">\n<label class=\"btn primary\">{ICON_CAMERA}<span id=\"camera-text\">{}</span><input id=\"camera\" type=\"file\" accept=\"image/*\" capture=\"environment\"></label>\n<label class=\"btn\">{ICON_GALLERY}<span id=\"gallery-text\">{}</span><input id=\"gallery\" type=\"file\" accept=\"image/*\" multiple></label>\n</div>",
        escape_html(&texto(lang, "phone.page.camera")),
        escape_html(&texto(lang, "phone.page.gallery"))
    )
}

fn tips_html(lang: &str) -> String {
    format!(
        "<section class=\"tips\"><h2>{}</h2><ol>\n<li>{}</li><li>{}</li><li>{}</li>\n</ol></section>",
        escape_html(&texto(lang, "phone.page.tipsTitle")),
        escape_html(&texto(lang, "phone.page.tipFrame")),
        escape_html(&texto(lang, "phone.page.tipLight")),
        escape_html(&texto(lang, "phone.page.tipPage"))
    )
}

fn cabeca(lang: &str, nonce: &str, look_css: &str, cast_css: &str) -> String {
    format!(
        "<!doctype html>\n<html lang=\"{}\">\n<head>\n<meta charset=\"utf-8\">\n<meta name=\"viewport\" content=\"width=device-width,initial-scale=1\">\n<meta name=\"referrer\" content=\"no-referrer\">\n<title>{}</title>\n<style nonce=\"{}\">{}",
        escape_html(lang),
        escape_html(&texto(lang, "phone.page.title")),
        escape_html(nonce),
        font_css()
    ) + look_css + cast_css + "</style>\n</head>\n"
}

/// A página do link vencido: o caminho tinha a forma da página, mas o token
/// não confere. O host a serve com 404, sem dizer nada sobre o token certo.
pub fn pagina_vencida_html(lang: &str, nonce: &str, look_css: &str, cast_css: &str) -> String {
    format!(
        "{cabeca}<body>\n<main class=\"phone-main\" data-state=\"offline\">\n{brand}\n<h1>{titulo}</h1>\n<section class=\"offline\" role=\"alert\"><strong>{gone}</strong></section>\n</main>\n</body>\n</html>",
        cabeca = cabeca(lang, nonce, look_css, cast_css),
        brand = brand_html(),
        titulo = escape_html(&texto(lang, "phone.page.title")),
        gone = escape_html(&texto(lang, "phone.page.gone"))
    )
}

/// HTML da página do celular (`phonePageHtml` fiel).
pub fn pagina_phone_html(
    lang: &str,
    nonce: &str,
    max_mb: u64,
    look_css: &str,
    cast_css: &str,
) -> String {
    let script = SCRIPT_JS
        .replace("__LIMITS_JSON__", LIMITS_JSON)
        .replace("__UPLOADER__", UPLOADER_JS);
    format!(
        "{cabeca}<body>\n<main class=\"phone-main\" data-state=\"start\">\n{brand}\n<h1>{titulo}</h1>\n{offline}\n<p class=\"lead\">{lead}</p>\n<div id=\"progress\"><div class=\"progress-line\"><strong id=\"status\" role=\"status\" aria-live=\"polite\"></strong><span id=\"ready\"></span></div><div class=\"bar\" aria-hidden=\"true\"><i id=\"bar-fill\"></i></div></div>\n{actions}\n{tips}\n<h2 class=\"sent-title\" hidden>{sent_title}</h2>\n<div id=\"sent\" aria-label=\"{sent_title_esc}\"></div>\n<p class=\"privacy\">{ICON_LOCK}<span>{privacy}</span></p>\n</main>\n<template id=\"done-mark\">{ICON_DONE}</template>\n<script id=\"texts\" type=\"application/json\">{texts}</script>\n<script nonce=\"{nonce}\">{script}</script>\n</body>\n</html>",
        cabeca = cabeca(lang, nonce, look_css, cast_css),
        brand = brand_html(),
        titulo = escape_html(&texto(lang, "phone.page.title")),
        offline = offline_html(lang),
        lead = escape_html(&texto(lang, "phone.page.lead")),
        actions = actions_html(lang),
        tips = tips_html(lang),
        sent_title = escape_html(&texto(lang, "phone.page.sentTitle")),
        sent_title_esc = escape_html(&texto(lang, "phone.page.sentTitle")),
        privacy = escape_html(&texto(lang, "phone.page.privacy")),
        texts = textos_json(lang, max_mb),
        nonce = escape_html(nonce),
        script = script
    )
}

#[cfg(test)]
mod test_pagina {
    use super::{pagina_phone_html, pagina_vencida_html, phone_cast_css, phone_look_css};

    #[test]
    fn pagina_tem_contrato_da_fiel() {
        let look = phone_look_css("dark", "graphite").unwrap();
        assert!(look.starts_with(":root{color-scheme:dark;"), "look: {look}");
        assert!(look.contains("--accent:"), "look com acento: {look}");
        let cast = phone_cast_css().unwrap();
        assert!(cast.contains("--amber:#e8862a"), "cast com âmbar");
        let html = pagina_phone_html("pt-BR", "nonce-teste", 15, &look, &cast);
        assert!(html.starts_with("<!doctype html>"));
        assert!(html.contains("Foto para a Summa"), "título pt-BR");
        assert!(html.contains("capture=\"environment\""), "botão da câmera");
        assert!(html.contains("nonce-teste"), "nonce no style/script");
        assert!(html.contains("createPhotoUploader"), "fila de envio embutida");
        assert!(html.contains("\"base\":20000"), "limites do envio");
        assert!(html.contains("/photo"), "POST para a rota da foto");
        let vencida = pagina_vencida_html("pt-BR", "n", &look, &cast);
        assert!(vencida.contains("parou de receber fotos"), "gone pt-BR");
        let en = pagina_phone_html("en", "n", 15, &look, &cast);
        assert!(en.contains("Photo for Summa"), "título en");
    }
}

