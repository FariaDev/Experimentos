// @ts-check
import {envolver} from './indice-caixas.mjs';

/* O PDF entrega uma fórmula em destaque aos pedaços: o limite da soma, o
   numerador e o denominador têm cada um a sua linha de base. Aqui os pedaços
   voltam a ser um bloco. Só junta quem está colado e não tem palavra de texto
   corrido; o que estiver dentro de um parágrafo continua com ele. */

/** @typedef {{base:number,corpo:number,mono:boolean,caixa:number[],texto:string,desce?:number,sobe?:number,incerta?:boolean}} Linha */

const LETRA_MATEMATICA=/[\u{1D400}-\u{1D7FF}]/gu;
const FUNCAO=/^(?:lim|sup|inf|limsup|liminf|max|min|máx|mín|sen|sin|cos|tan|cot|sec|csc|cossec|cotg|arcsen|arcsin|arccos|arctan|arctg|senh|sinh|cosh|tanh|log|exp|det|dim|ker|mod|mdc|mmc|gcd|lcm|deg|arg|argmax|argmin|div|rot|grad|var|cov|d\p{L}(?:d\p{L})+)$/iu;
/* Ligações de uma definição por casos; sozinhas são texto. */
const LIGACAO=/^(?:caso|contrário|senão|para|todo|quando|if|for|all|otherwise|else)$/iu;
const OPERADOR=/[=<>≤≥≠≈∼≡∝±×÷→↦⇒⇔∑∏∫∬∮√∂∇∈∉⊂⊆∪∩+−∞]|\blim\b/u;
/* "1.2 …", "3. …", "b) …": abre um item e não é pedaço da fórmula de cima. */
const ITEM=/^\s*(?:\d+\.\d+(?=\s|[.):]|$)|\d{1,2}[.)]\s|\(?[a-z]\)\s)/iu;
const NUMERO_DA_EQUACAO=/^\s*[([]\s*\p{Lu}?\d+(?:[.–-]\d+)*\s*\p{Ll}?\s*[)\]]\s*$/u;

/** @param {string} texto */
function palavras(texto){
 return texto.replace(LETRA_MATEMATICA,' ').match(/\p{L}{3,}/gu)||[];
}
/** Sem palavra de texto corrido. @param {Linha} linha */
function soFormula({texto}){
 const ditas=palavras(texto),ligacoes=ditas.filter(p=>LIGACAO.test(p));
 return ditas.every(p=>FUNCAO.test(p)||LIGACAO.test(p))&&(!ligacoes.length||/[^\p{L}\s.,;:]/u.test(texto));
}

/** Distância entre dois intervalos; negativa quando se cruzam.
 * @param {number} a @param {number} la @param {number} b @param {number} lb */
const vao=(a,la,b,lb)=>Math.max(a,b)-Math.min(a+la,b+lb);
/** @param {number[]} a @param {number[]} b */
const vaoX=(a,b)=>vao(a[0],a[2],b[0],b[2]);
/** @param {number[]} a @param {number[]} b */
const vaoY=(a,b)=>vao(a[1],a[3],b[1],b[3]);

/** O corredor entre duas colunas de texto, se a página tiver.
 * @param {Linha[]} prosa @returns {number|null} */
function corredor(prosa){
 const corridas=prosa.filter(l=>palavras(l.texto).length>=3);
 if(corridas.length<4)return null;
 const [x,,largura]=envolver(corridas.map(l=>l.caixa)),meio=x+largura/2,folga=largura*.02;
 const esquerda=corridas.filter(l=>l.caixa[0]+l.caixa[2]<=meio+folga).length;
 const direita=corridas.filter(l=>l.caixa[0]>=meio-folga).length;
 return esquerda>=2&&direita>=2&&esquerda+direita>=corridas.length/2?meio:null;
}

/** A linha é do parágrafo: continua a de cima ou segue na de baixo, na mesma margem.
 * @param {Linha} linha @param {Linha[]} prosa */
function doParagrafo(linha,prosa){
 return prosa.some(p=>{
  const [cima,baixo]=p.base<linha.base?[p,linha]:[linha,p];
  const passo=baixo.base-cima.base;
  return passo>0&&passo<=1.4*cima.corpo+(cima.desce||0)+(baixo.sobe||0)&&Math.abs(p.caixa[0]-linha.caixa[0])<=3
   &&Math.abs(p.corpo-linha.corpo)<1;
 });
}

/** Limite ou fração escritos no meio de uma linha de texto.
 * @param {Linha} linha @param {Linha[]} prosa */
function dentroDoTexto(linha,prosa){
 const area=linha.caixa[2]*linha.caixa[3];
 return prosa.some(p=>{
  const x=-vaoX(linha.caixa,p.caixa),y=-vaoY(linha.caixa,p.caixa);
  return x>0&&y>0&&x*y>.3*area;
 });
}

/** @param {Linha} a @param {Linha} b @param {number|null} meio */
function coladas(a,b,meio){
 if(meio!==null){
  const lado=(/** @type {Linha} */ l)=>l.caixa[0]+l.caixa[2]/2<meio;
  if(lado(a)!==lado(b))return false;
 }
 const corpo=Math.max(a.corpo,b.corpo),x=vaoX(a.caixa,b.caixa),y=vaoY(a.caixa,b.caixa);
 return y<0?x<=corpo*2.5:y<=corpo*.5&&x<=corpo*.5;
}

/**
 * Reúne as linhas de cada fórmula em destaque partida em mais de uma linha.
 * @param {Linha[]} linhas @param {number} corpoTexto corpo do texto da página
 * @returns {Linha[][]} cada fórmula com as suas linhas, de cima para baixo
 * @example const formulas=reunirFormulas(linhas,11);
 */
export function reunirFormulas(linhas,corpoTexto){
 const dePartida=linhas.filter(l=>!l.mono);
 const candidatas=dePartida.filter(l=>soFormula(l)&&!ITEM.test(l.texto)&&l.corpo<Math.max(13,corpoTexto*1.3));
 const prosa=dePartida.filter(l=>!candidatas.includes(l));
 const meio=corredor(prosa);
 const numeros=candidatas.filter(l=>NUMERO_DA_EQUACAO.test(l.texto));
 const pedacos=candidatas.filter(l=>!numeros.includes(l)&&!doParagrafo(l,prosa)&&!dentroDoTexto(l,prosa));
 const livres=new Set(pedacos),formulas=[];
 for(const inicio of pedacos){
  if(!livres.has(inicio))continue;
  livres.delete(inicio);
  const grupo=[inicio];
  for(const atual of grupo)for(const outra of livres)if(coladas(atual,outra,meio)){livres.delete(outra);grupo.push(outra);}
  if(!grupo.some(l=>l.corpo>=corpoTexto*.85&&OPERADOR.test(l.texto)))continue;
  /* O número da equação fica na margem, na altura da fórmula. */
  const caixa=envolver(grupo.map(l=>l.caixa));
  for(const numero of numeros){
   const altura=numero.caixa[1]+numero.caixa[3]/2;
   if(altura<caixa[1]||altura>caixa[1]+caixa[3]||grupo.includes(numero))continue;
   if(meio!==null&&(numero.caixa[0]<meio)!==(caixa[0]+caixa[2]/2<meio))continue;
   const entre=dePartida.some(l=>l!==numero&&!grupo.includes(l)&&vaoY(l.caixa,numero.caixa)<0
    &&l.caixa[0]>=Math.min(caixa[0],numero.caixa[0])&&l.caixa[0]<Math.max(caixa[0],numero.caixa[0]));
   if(!entre)grupo.push(numero);
  }
  if(grupo.length>1)formulas.push(grupo.sort((a,b)=>a.base-b.base||a.caixa[0]-b.caixa[0]));
 }
 return formulas;
}

/**
 * Texto da fórmula na ordem de leitura: cada igualdade da esquerda para a
 * direita, com os limites depois do trecho a que pertencem.
 * @param {Linha[]} formula @param {number} corpoTexto
 * @example textoDaFormula(formula,11); // 'S_n = ∑ f(x_i) i=1 n b − a n'
 */
export function textoDaFormula(formula,corpoTexto){
 const numeros=formula.filter(l=>NUMERO_DA_EQUACAO.test(l.texto));
 const partes=formula.filter(l=>!numeros.includes(l));
 const principais=partes.filter(l=>l.corpo>=corpoTexto*.85&&OPERADOR.test(l.texto));
 /** @type {Linha[][]} */
 const fileiras=[];
 for(const linha of principais){
  const vizinhas=fileiras.filter(f=>f.some(l=>vaoY(l.caixa,linha.caixa)<-1&&vaoX(l.caixa,linha.caixa)>=-1));
  const nova=[...vizinhas.flat(),linha];
  for(const f of vizinhas)fileiras.splice(fileiras.indexOf(f),1);
  fileiras.push(nova);
 }
 const centro=(/** @type {Linha} */ l)=>l.caixa[1]+l.caixa[3]/2;
 const alturas=fileiras.map(f=>centro(f.reduce((a,b)=>b.caixa[2]>a.caixa[2]?b:a)));
 for(const linha of partes)if(!principais.includes(linha)){
  const perto=alturas.reduce((melhor,y,i)=>Math.abs(y-centro(linha))<Math.abs(alturas[melhor]-centro(linha))?i:melhor,0);
  fileiras[perto].push(linha);
 }
 const ordem=fileiras.map((f,i)=>({f,y:alturas[i]})).sort((a,b)=>a.y-b.y);
 return [...ordem.flatMap(({f})=>f.sort((a,b)=>a.caixa[0]-b.caixa[0]||b.base-a.base)),...numeros].map(l=>l.texto).join(' ');
}

/**
 * Tira as figuras que são só o traço da fração ou da raiz de uma fórmula.
 * @template {{caixa:number[]}} F
 * @param {F[]} figuras @param {{caixa:number[],formula?:boolean}[]} blocos
 * @returns {F[]}
 * @example const figuras=semTracos(detectarFiguras(imagem,mascaras),blocos);
 */
export function semTracos(figuras,blocos){
 /* A figura vem arredondada para a grade de 8 px (10,7 pt). */
 const folga=11,formulas=blocos.filter(b=>b.formula).map(b=>b.caixa);
 return figuras.filter(({caixa:[x,y,w,h]})=>!formulas.some(([a,b,c,d])=>
  x>=a-folga&&y>=b-folga&&x+w<=a+c+folga&&y+h<=b+d+folga));
}
