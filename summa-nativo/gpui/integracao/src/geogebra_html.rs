//! O GeoGebra embutido: a página `ggb.html` da Summa (modo online) servida
//! como HTML direto ao webview nativo do GPUI, via crate `gpui-webview`
//! (wry/WKWebView) no rev fixado em REGRAS.md.
//!
//! No Tauri a mesma página roda num iframe (`ggb.html` copiado); aqui não
//! há iframe porque o próprio webview já é a página: o HTML sobe com
//! `with_html` e o applet continua vindo da web (`deployggb.js`), que é o
//! modo online que o protótipo Tauri exercita. O pacote offline
//! (`mesa-ggb://`) não foi portado — ver README da integração.
//!
//! Quando o applet avisa `appletOnLoad`, a página posta `ggb-pronto` pela
//! IPC do wry; [`criar_webview_geogebra`] grava o sinal num `AtomicBool`
//! que a vista consome (estado "carregado" + evento de medição).

use std::sync::{
    Arc,
    atomic::{AtomicBool, Ordering},
};

use gpui_kit::{App, AppContext as _, Entity, Window};
use gpui_webview::WebView;

/// A página do applet, adaptada de `summa-nativo/tauri/public/ggb.html`
/// (modo online): mesmo `deployggb.js`, mesmos parâmetros da Suíte; o
/// ganho é só o aviso por IPC no load, que o iframe nao tinha.
pub const HTML_GGB: &str = r##"<!doctype html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8">
  <title>GeoGebra</title>
  <style>
    html,body{margin:0;height:100%;overflow:hidden;background:#fff}
    #ggb{position:absolute;inset:0}
    #ggb-loading{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;flex-direction:column;gap:10px;color:#555;font:13px -apple-system,BlinkMacSystemFont,sans-serif;z-index:2;pointer-events:none}
    #ggb-loading.hidden{display:none}
    #ggb-error{position:absolute;inset:0;display:none;align-items:center;justify-content:center;padding:30px;color:#444;font:13px -apple-system,BlinkMacSystemFont,sans-serif;text-align:center;line-height:1.6;background:#fff;z-index:3}
  </style>
</head>
<body>
  <div id="ggb"></div>
  <div id="ggb-loading">Carregando o GeoGebra…<small>precisa de internet na primeira abertura</small></div>
  <div id="ggb-error"></div>
  <script>
    window.__ggbReady=false;
    function ggbSize(){
      const el=document.getElementById('ggb');
      return {width:Math.max(320,el.clientWidth||window.innerWidth||800),height:Math.max(240,el.clientHeight||window.innerHeight||600)};
    }
    let fitTimer=0;
    function reloadApplet(){clearTimeout(fitTimer);fitTimer=setTimeout(()=>{if(window.__ggbReady)location.reload();},200);}
    function ggbFail(message){
      const el=document.getElementById('ggb-error');
      el.textContent='Não foi possível carregar o GeoGebra. '+message;
      el.style.display='flex';
    }
    window.addEventListener('resize',reloadApplet);
    window.addEventListener('error',e=>{if(!window.__ggbReady)ggbFail('Erro de script ('+(e.message||'sem mensagem')+').');},true);
    setTimeout(()=>{
      if(!window.__ggbReady)ggbFail('Verifique a conexão com a internet e recarregue a aba.');
    },20000);
    function startApplet(){
    try{
      if(typeof GGBApplet==='function'){
        const fit=ggbSize();
        const params={
          appName:'suite',
          width:fit.width,height:fit.height,
          showToolBar:true,showAlgebraInput:true,showMenuBar:true,
          showZoomButtons:true,enableShiftDragZoom:true,
          showKeyboardOnFocus:false,
          language:'pt',preventFocus:false,
          appletOnLoad:()=>{
            window.__ggbReady=true;
            document.getElementById('ggb-loading').classList.add('hidden');
            const err=document.getElementById('ggb-error');err.style.display='none';err.textContent='';
            try{window.ipc&&window.ipc.postMessage('ggb-pronto');}catch(e){}
          }
        };
        const applet=new GGBApplet(params,'5.0');
        applet.inject('ggb');
      }
    }catch(e){ggbFail('('+e.message+')');}
    }
    const loader=document.createElement('script');
    loader.src='https://www.geogebra.org/apps/deployggb.js';
    loader.onload=startApplet;
    document.head.append(loader);
  </script>
</body>
</html>
"##;

/// Cria o webview do GeoGebra como filho da janela e devolve a entidade e
/// o sinal de "applet carregado" (ligado quando a página posta o IPC).
/// O chamador guarda a entidade na vista e vigia o sinal com um timer.
pub fn criar_webview_geogebra(
    window: &mut Window,
    cx: &mut App,
) -> Result<(Entity<WebView>, Arc<AtomicBool>), wry::Error> {
    let pronto = Arc::new(AtomicBool::new(false));
    let sinal = pronto.clone();
    let builder = wry::WebViewBuilder::new()
        .with_html(HTML_GGB)
        .with_devtools(cfg!(debug_assertions))
        .with_ipc_handler(move |requisicao| {
            if requisicao.body() == "ggb-pronto" {
                sinal.store(true, Ordering::SeqCst);
            }
        });
    let webview = WebView::build(builder, window, cx)?;
    Ok((cx.new(|_cx| webview), pronto))
}

/// Esquema de cor que a página enxerga (`prefers-color-scheme`), do tema
/// da janela. A UI do applet da Suíte é sempre clara; isto só deixa o
/// chrome da página acompanhar o tema do app.
pub fn tema_da_pagina(escuro: bool) -> wry::Theme {
    if escuro { wry::Theme::Dark } else { wry::Theme::Light }
}
