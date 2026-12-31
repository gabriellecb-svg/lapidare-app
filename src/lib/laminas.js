/* Lâminas de uma página, com texto e desenhos feitos para o Lapidare, sobre o timbrado da Gabrielle.
   Área útil da folha A4: de 47 a 277 mm. */
import { esc } from './timbrado.js';
const CONTATOS = ['(84) 99651-7605', '@gabybarbosal', 'nutrigabybarbosa@gmail.com'];

const CSS = `
@page { size: A4; margin: 0 } * { box-sizing: border-box; margin: 0; -webkit-print-color-adjust: exact; print-color-adjust: exact }
html, body { background: #fff } body { font: 400 11.5pt/1.38 Urbanist, Arial, sans-serif; color: #333c3f; width: 210mm; height: 296.8mm; margin: 0 auto; position: relative; overflow: hidden }
.fundo { position: absolute; inset: 0; width: 210mm; height: 297mm } .ct { position: absolute; top: 283.3mm; font-size: 10pt; line-height: 5mm; color: #5F7277 }
main { position: absolute; left: 16mm; right: 16mm; top: 45mm; height: 233mm; display: flex; flex-direction: column; gap: 4.6mm; justify-content: space-between } main > * { flex-shrink: 0 }
h1 { font-size: 28pt; line-height: 1.05; font-weight: 600; color: #5F7277; letter-spacing: -.3pt } .sub { font-size: 13pt; margin-top: 2mm; color: #4d5b5f; max-width: 178mm }
h2 { font-size: 14.5pt; line-height: 1.2; font-weight: 600; color: #5F7277; margin-bottom: 1.5mm } b { font-weight: 600 }
ul { padding-left: 4.5mm } li { margin-top: 1.2mm } li::marker { color: #BC9D80 } svg { display: block } svg text { font-family: Urbanist, Arial, sans-serif }
.l { display: flex; gap: 8mm } .l > * { flex: 1; min-width: 0 } .cx { background: #F8F5F4; border-radius: 4mm; padding: 4mm 5.5mm } .az { background: #E6EDF0 } .fim { background: #5F7277; color: #fff; border-radius: 4mm; padding: 4.5mm 6mm; font-size: 13pt } .fim b { color: #F1E3D6 }
.passo { display: grid; grid-template-columns: 11mm 1fr; gap: 0 3mm } .n { width: 10mm; height: 10mm; border-radius: 50%; background: #BC9D80; color: #fff; font-weight: 600; font-size: 15pt; line-height: 10mm; text-align: center }
table { width: 100%; border-collapse: collapse } td, th { text-align: left; padding: 1.4mm 2mm 1.4mm 0; border-bottom: .3mm solid #CEB9A6; font-weight: 400 } th { font-weight: 600; color: #5F7277 } tr:last-child td { border: 0 }`;

const rotulos = `
<div><h1>Como ler um rótulo em três olhadas</h1><p class="sub">Você não precisa decorar tabela. Precisa saber onde olhar.</p></div>
<div class="l" style="gap:7mm">
<svg viewBox="0 0 280 420" style="flex:0 0 74mm" aria-hidden="true">
<path d="M34 34h212l10 18v336l-10 18H34l-10-18V52z" fill="#CEB9A6"/><path d="M34 34h212l10 18H24z" fill="#BC9D80"/><path d="M24 388h232l-10 18H34z" fill="#BC9D80"/>
<path d="M40 34v16M54 34v16M68 34v16M82 34v16M96 34v16M110 34v16M124 34v16M138 34v16M152 34v16M166 34v16M180 34v16M194 34v16M208 34v16M222 34v16M236 34v16" stroke="#fff" stroke-opacity=".5" stroke-width="2"/>
<text x="140" y="92" text-anchor="middle" font-size="27" font-weight="600" fill="#fff">Biscoito</text><text x="140" y="113" text-anchor="middle" font-size="14" fill="#fff">sabor de sempre</text>
<rect x="152" y="126" width="88" height="54" rx="5" fill="#fff" stroke="#2c3335" stroke-width="2.5"/><circle cx="170" cy="147" r="9" fill="none" stroke="#2c3335" stroke-width="3.5"/><path d="m177 154 8 9" stroke="#2c3335" stroke-width="4.5" stroke-linecap="round"/><rect x="190" y="135" width="44" height="36" rx="3" fill="#2c3335"/><text x="212" y="149" text-anchor="middle" font-size="9.5" font-weight="600" fill="#fff">ALTO EM</text><text x="212" y="162" text-anchor="middle" font-size="9.5" fill="#fff">açúcar</text>
<circle cx="78" cy="152" r="25" fill="#E9D8C5"/><circle cx="69" cy="145" r="4" fill="#8d6f53"/><circle cx="86" cy="149" r="4.5" fill="#8d6f53"/><circle cx="74" cy="162" r="4" fill="#8d6f53"/><circle cx="90" cy="163" r="3" fill="#8d6f53"/>
<rect x="42" y="198" width="196" height="68" rx="5" fill="#fff"/><text x="52" y="217" font-size="13" font-weight="600" fill="#5F7277">Ingredientes</text><text x="52" y="235" font-size="12.5" fill="#333c3f"><tspan font-weight="600" fill="#9a7550">Açúcar</tspan>, farinha de trigo,</text><text x="52" y="252" font-size="12.5" fill="#333c3f">gordura vegetal, xarope...</text>
<rect x="42" y="280" width="196" height="94" rx="5" fill="#fff"/><rect x="136" y="280" width="54" height="94" fill="#E6EDF0"/><path d="M42 302h196M42 326h196M42 350h196" stroke="#CEB9A6"/><g font-size="11.5" fill="#333c3f"><text x="143" y="296" font-weight="600">100 g</text><text x="196" y="296">porção</text><text x="50" y="318">Açúcar ad.</text><text x="147" y="318" font-weight="600">32 g</text><text x="197" y="318">9,6 g</text><text x="50" y="342">Gord. sat.</text><text x="147" y="342" font-weight="600">5 g</text><text x="197" y="342">1,5 g</text><text x="50" y="366">Sódio</text><text x="147" y="366" font-weight="600">240 mg</text><text x="197" y="366">72 mg</text></g>
<g font-size="17" font-weight="600" fill="#fff" text-anchor="middle"><circle cx="246" cy="126" r="14" fill="#5F7277"/><text x="246" y="132">1</text><circle cx="246" cy="200" r="14" fill="#5F7277"/><text x="246" y="206">2</text><circle cx="246" cy="282" r="14" fill="#5F7277"/><text x="246" y="288">3</text></g></svg>
<div style="display:flex;flex-direction:column;justify-content:space-between;padding:1mm 0">
<div class="passo"><span class="n">1</span><div><h2>A lupa na frente</h2><p>Ela avisa quando há muito açúcar adicionado, gordura saturada ou sódio. Não é proibição. É um convite para olhar a frequência.</p></div></div>
<div class="passo"><span class="n">2</span><div><h2>A lista de ingredientes</h2><p>Vem em ordem de quantidade: o primeiro é o que mais tem. Se o açúcar abre a lista, ele é a base do produto.</p></div></div>
<div class="passo"><span class="n">3</span><div><h2>A coluna de 100 g</h2><p>É ela que permite comparar dois produtos. A porção muda de uma marca para outra e confunde.</p></div></div>
</div></div>
<div class="l"><div class="cx" style="flex:1.25"><h2>Quando a lupa aparece</h2><table><tr><th>Tem isto ou mais</th><th>Em 100 g</th><th>Em 100 ml</th></tr><tr><td>Açúcar adicionado</td><td>15 g</td><td>7,5 g</td></tr><tr><td>Gordura saturada</td><td>6 g</td><td>3 g</td></tr><tr><td>Sódio</td><td>600 mg</td><td>300 mg</td></tr></table><p style="font-size:9.5pt;color:#5F7277;margin-top:1mm">Anvisa, Instrução Normativa 75, de 2020.</p></div>
<div class="cx az"><h2>Açúcar com outro nome</h2><p>Xarope de glicose, xarope de milho, açúcar invertido, maltose, dextrose, melado.</p><p style="margin-top:2.5mm"><b>"Zero", "fit" e "integral"</b> são palavras da frente. A resposta está atrás.</p></div></div>
<div class="fim"><b>Rótulo não é prova.</b> Escolha um produto que você compra sempre e compare com outro na próxima ida ao mercado. Um por vez já muda a casa.</div>`;

const intestino = `
<div><h1>Intestino preso: o que ajuda de verdade</h1><p class="sub">Não é um alimento milagroso. São três coisas andando juntas.</p></div>
<svg viewBox="0 0 890 252" style="height:42mm;width:100%" aria-hidden="true"><path d="M150 100C300 20 590 20 740 100" fill="none" stroke="#CEB9A6" stroke-width="5" stroke-dasharray="2 13" stroke-linecap="round"/>
<circle cx="150" cy="100" r="82" fill="#F1E8E0"/><circle cx="445" cy="100" r="82" fill="#E6EDF0"/><circle cx="740" cy="100" r="82" fill="#F1E8E0"/>
<path d="M112 92c0-28 18-40 38-34 20-6 38 6 38 34 0 32-20 56-38 50-18 6-38-18-38-50z" fill="#BC9D80"/><path d="M150 60c-2-14 3-22 11-28" stroke="#5F7277" stroke-width="6" fill="none" stroke-linecap="round"/><path d="M160 42c10-12 25-12 33-7-8 12-22 15-33 7z" fill="#89A5B1"/><path d="M127 82c1-9 5-13 11-15" stroke="#fff" stroke-opacity=".7" stroke-width="5" fill="none" stroke-linecap="round"/>
<path d="M407 46h76l-9 104a8 8 0 0 1-8 7h-42a8 8 0 0 1-8-7z" fill="#fff" stroke="#5F7277" stroke-width="5"/><path d="M412 82c12-8 20 6 33 0s22-6 33 0l-6 66a5 5 0 0 1-5 4h-44a5 5 0 0 1-5-4z" fill="#89A5B1"/>
<circle cx="748" cy="45" r="14" fill="#5F7277"/><path d="M744 66c-5 18-8 26-8 40l24 20 5 28M736 106l-12 24-22 12M744 70l-22 17-3 20M746 70l18 17 20-2" fill="none" stroke="#5F7277" stroke-width="12" stroke-linecap="round" stroke-linejoin="round"/>
<g text-anchor="middle" fill="#5F7277"><g font-size="25" font-weight="600"><text x="150" y="213">Fibra</text><text x="445" y="213">Água</text><text x="740" y="213">Movimento</text></g><g font-size="18.5" fill="#333c3f"><text x="150" y="240">dá volume</text><text x="445" y="240">deixa macio</text><text x="740" y="240">faz andar</text></g></g></svg>
<div class="l"><div><h2>No prato, aos poucos</h2><ul><li>Fruta com casca ou bagaço: laranja, ameixa, mamão, pera, kiwi.</li><li>Feijão, lentilha ou grão-de-bico todos os dias.</li><li>Verdura no almoço e no jantar.</li><li>Uma colher de aveia, chia ou linhaça.</li></ul><p style="margin-top:2.5mm"><b>Comece por um item e some outro a cada semana.</b> Fibra demais de uma vez, ou sem água, dá gases e pode prender mais.</p></div>
<div class="cx" style="display:flex;gap:4mm;align-items:center"><svg viewBox="0 0 170 215" style="flex:0 0 33mm" aria-hidden="true"><path d="M98 118h56v14c0 22-12 32-26 34v34H98z" fill="#fff" stroke="#89A5B1" stroke-width="5" stroke-linejoin="round"/><rect x="142" y="70" width="22" height="54" rx="5" fill="#fff" stroke="#89A5B1" stroke-width="5"/><path d="M6 200h158" stroke="#CEB9A6" stroke-width="4" stroke-linecap="round"/><rect x="18" y="172" width="50" height="28" rx="4" fill="#BC9D80"/><circle cx="82" cy="30" r="17" fill="#5F7277"/><path d="M89 54c12 18 24 38 26 60L56 96l-10 68H30" fill="none" stroke="#5F7277" stroke-width="16" stroke-linecap="round" stroke-linejoin="round"/><path d="M92 62 66 86" stroke="#5F7277" stroke-width="10" stroke-linecap="round"/></svg><div><h2>No banheiro</h2><p>Pés em um banquinho, joelhos acima do quadril, tronco um pouco para a frente. Sem força e sem pressa.</p></div></div></div>
<div class="l"><div class="cx az"><h2>Na rotina</h2><ul><li>Vá quando der vontade. Segurar ensina o intestino a esperar.</li><li>Tente depois do café da manhã, sempre no mesmo horário.</li><li>Caminhe um pouco todos os dias.</li><li>Laxante e chá laxativo só com orientação.</li></ul></div>
<div class="cx" style="border:.5mm solid #BC9D80"><h2>Procure atendimento se houver</h2><ul><li>Sangue nas fezes.</li><li>Perda de peso sem explicação.</li><li>Dor forte ou que não passa.</li><li>Mudança repentina do intestino.</li><li>Vômito com barriga inchada: é urgência.</li></ul></div></div>
<div class="fim"><b>Cada corpo tem seu ritmo.</b> Mais do que ir todo dia, conta ir sem dor, sem esforço e sair com a sensação de que terminou.</div>`;

const gota = (x, cor) => '<path d="M' + x + ' 12c19 26 29 40 29 56a29 29 0 0 1-58 0c0-16 10-30 29-56z" fill="' + cor + '" stroke="#CEB9A6" stroke-width="2"/>';
const hidratacao = `
<div><h1>Água no dia real</h1><p class="sub">Para quem só lembra de beber quando a dor de cabeça chega.</p></div>
<div class="l" style="gap:9mm"><svg viewBox="22 0 268 372" style="flex:0 0 66mm" aria-hidden="true"><rect x="66" y="6" width="68" height="30" rx="7" fill="#BC9D80"/><path d="M72 36h56v20c0 14 36 18 36 52v234a20 20 0 0 1-20 20H56a20 20 0 0 1-20-20V108c0-34 36-38 36-52z" fill="#fff" stroke="#5F7277" stroke-width="5"/><path d="M39 128c20-9 40 8 61 0s42-8 61 0v212a18 18 0 0 1-18 19H57a18 18 0 0 1-18-19z" fill="#89A5B1" fill-opacity=".75"/><path d="M40 186h34M40 244h34M40 302h34" stroke="#fff" stroke-width="4" stroke-linecap="round"/><path d="M144 146v170" stroke="#fff" stroke-opacity=".5" stroke-width="8" stroke-linecap="round"/>
<g font-size="17" fill="#5F7277" font-weight="600"><text x="178" y="160">Ao acordar</text><text x="178" y="219">Até o almoço</text><text x="178" y="277">À tarde</text><text x="178" y="335">Até o jantar</text></g></svg>
<div style="display:flex;flex-direction:column;gap:5mm"><div class="cx az"><h2>Minha meta do dia</h2><p style="font-size:17pt;color:#5F7277">__________ litros</p><p>A quantidade muda com peso, calor, treino, gestação e saúde. Preenchemos juntas na consulta.</p></div>
<div><h2>Para lembrar sem depender da memória</h2><ul><li>Garrafa à vista, na mesa, e não na bolsa.</li><li>Cole a água em algo que já acontece: escovar os dentes, tomar café, buscar as crianças.</li><li>Divida em quatro partes, como na garrafa ao lado.</li><li>Não gosta de água pura? Use limão, hortelã, rodela de laranja ou gelo.</li><li>Alarme vale. No TDAH, ajuda muito.</li></ul></div></div></div>
<div class="cx"><div class="l" style="align-items:center;gap:7mm"><svg viewBox="0 0 400 104" style="flex:0 0 80mm" aria-hidden="true">${gota(40, '#FBF6DC')}${gota(120, '#F6EAA6')}${gota(200, '#EFD768')}${gota(280, '#DDB23B')}${gota(360, '#B9812B')}</svg><div><h2>A cor do xixi conta</h2><p><b>As duas primeiras:</b> bom sinal. <b>Do meio em diante:</b> beba mais. Vitaminas do complexo B e alguns remédios também mudam a cor.</p></div></div></div>
<div class="l"><div><h2>O que entra na conta</h2><ul><li>Água, água de coco, leite, chá sem açúcar e café, com moderação.</li><li>Frutas, sopas e verduras ajudam.</li><li>Refrigerante, suco adoçado e álcool não substituem água.</li></ul></div><div><h2>Dias que pedem mais</h2><ul><li>Calor forte e treino.</li><li>Febre, vômito ou diarreia.</li><li>Amamentação.</li><li>Mais fibras no prato.</li><li>Remédio que tira a fome e a sede.</li></ul></div></div>
<div class="fim"><b>Atenção:</b> quem tem problema no coração ou nos rins pode precisar limitar líquidos. Nesse caso, vale o que o médico orientou.</div>`;

const festas = `
<div><h1>Festa é para viver, não para compensar</h1><p class="sub">Uma refeição não desfaz o seu cuidado. A culpa atrapalha mais do que a sobremesa.</p></div>
<svg viewBox="0 0 890 218" style="height:39mm;width:100%" aria-hidden="true"><path d="M30 190h830" stroke="#CEB9A6" stroke-width="8" stroke-linecap="round"/><path d="M30 20c90 46 180 46 277 6 90 44 186 44 277 0 92 42 180 40 276-6" fill="none" stroke="#89A5B1" stroke-width="3"/>
<g>${[[90, 45, '#BC9D80'], [165, 55, '#89A5B1'], [240, 47, '#CEB9A6'], [370, 51, '#5F7277'], [445, 59, '#BC9D80'], [520, 49, '#89A5B1'], [650, 49, '#CEB9A6'], [725, 54, '#BC9D80'], [800, 41, '#5F7277']].map(([x, y, c]) => '<path d="M' + (x - 17) + ' ' + (y - 3) + 'h34l-17 34z" fill="' + c + '"/>').join('')}</g>
<ellipse cx="445" cy="178" rx="128" ry="13" fill="#E6EDF0"/><path d="M350 172c0-52 38-72 95-72s95 20 95 72z" fill="#BC9D80"/><path d="M350 172c0-20 5-35 14-46 12 16 24 16 34 2 12 16 26 16 38 0 12 16 28 16 40 0 12 14 26 14 38-2 14 8 26 26 26 46z" fill="#F1E3D6"/><circle cx="445" cy="93" r="11" fill="#5F7277"/>
<ellipse cx="170" cy="184" rx="88" ry="10" fill="#E6EDF0"/><circle cx="135" cy="160" r="21" fill="#89A5B1"/><circle cx="176" cy="154" r="24" fill="#BC9D80"/><circle cx="212" cy="164" r="18" fill="#CEB9A6"/><path d="M176 130c0-9 5-14 12-17" stroke="#5F7277" stroke-width="5" fill="none" stroke-linecap="round"/>
<path d="M662 104h50l-5 34c-3 16-37 16-40 0z" fill="#E6EDF0" stroke="#5F7277" stroke-width="4"/><path d="M687 150v32M670 184h34" stroke="#5F7277" stroke-width="5" stroke-linecap="round"/><path d="M752 104h50l-5 34c-3 16-37 16-40 0z" fill="#F1E3D6" stroke="#5F7277" stroke-width="4"/><path d="M777 150v32M760 184h34" stroke="#5F7277" stroke-width="5" stroke-linecap="round"/></svg>
<div class="l" style="gap:5mm">
<div class="cx"><h2>Antes</h2><ul><li>Faça as refeições do dia normalmente. Chegar com muita fome tira a escolha da sua mão.</li><li>Beba água.</li><li>Leve um prato que você gosta e que os outros também comem.</li></ul></div>
<div class="cx az"><h2>Durante</h2><ul><li>Olhe tudo antes de servir.</li><li>Escolha o que só tem naquela festa. O de sempre pode esperar.</li><li>Sente para comer e converse.</li><li>Se for beber álcool, coma antes e alterne com água. Não dirija.</li></ul></div>
<div class="cx"><h2>Depois</h2><ul><li>Na próxima refeição, volte à sua comida de costume.</li><li>Sem jejum, sem "detox", sem treino de castigo.</li><li>O peso do dia seguinte mostra mais líquido do que gordura.</li></ul></div></div>
<div class="l"><div><h2>Se comentarem do prato ou do corpo</h2><p style="margin-top:2mm;padding-left:4mm;border-left:1mm solid #BC9D80">"Hoje eu quero falar de outra coisa."</p><p style="margin-top:2mm;padding-left:4mm;border-left:1mm solid #BC9D80">"Estou satisfeita, obrigada. Estava ótimo."</p><p style="margin-top:2mm;padding-left:4mm;border-left:1mm solid #BC9D80">"Meu corpo não é assunto de mesa."</p></div>
<div><h2>Se a sua família é neurodivergente</h2><ul><li>Leve o alimento seguro da criança, sem pedir desculpa por isso.</li><li>Combine um canto quieto para as pausas.</li><li>Avise antes o que vai acontecer e quanto tempo vocês ficam.</li><li>Ir embora cedo também é participar.</li></ul></div></div>
<div class="fim"><b>Comeu mais do que queria?</b> Acontece. Pergunte com carinho o que faltou: comida ao longo do dia, descanso ou companhia. E siga.</div>`;

export const LAMINAS = [
  { id: 'rotulos', tema: 'Dia a dia', titulo: 'Como ler rótulos', html: rotulos },
  { id: 'intestino', tema: 'Dia a dia', titulo: 'Intestino preso', html: intestino },
  { id: 'hidratacao', tema: 'Dia a dia', titulo: 'Hidratação', html: hidratacao },
  { id: 'festas', tema: 'Dia a dia', titulo: 'Festas sem culpa', html: festas },
];

/* O timbrado sem a marca-d'água do meio, para não brigar com os desenhos */
let fundo = null;
export const carregarFundo = () => (fundo ??= fetch('/timbrado.svg').then(r => { if (!r.ok) throw new Error('timbrado'); return r.text(); }).then(t => t.replaceAll('fill-opacity=".2"', 'fill-opacity="0"')).catch(e => { fundo = null; throw e; }));
export const paginaLamina = (l, svg) => '<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"><title>' + esc(l.titulo) + ' - Gabrielle Barbosa Nutricionista</title><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Urbanist:wght@400;600&display=swap"><style>' + CSS + '</style></head><body>'
  + svg.replace('<svg ', '<svg class="fundo" ') + CONTATOS.map((c, i) => '<span class="ct" style="left:' + [24.5, 74.5, 130][i] + 'mm">' + c + '</span>').join('') + '<main>' + l.html + '</main></body></html>';

/* Abre em janela própria e chama a impressão quando a fonte chegar */
export function imprimirLamina(l, svg) {
  const w = window.open('', '_blank');
  if (!w) return window.alert('O navegador bloqueou a janela. Permita pop-ups para gerar o PDF.');
  w.document.write(paginaLamina(l, svg)); w.document.close(); w.focus();
  let foi = false;
  const imprimir = () => { if (!foi && !w.closed) { foi = true; w.print(); } };
  const link = w.document.querySelector('link');
  new Promise(r => { if (link.sheet) r(); else { link.onload = r; link.onerror = r; } }).then(() => Promise.all([w.document.fonts.load('400 12pt Urbanist'), w.document.fonts.load('600 12pt Urbanist')])).catch(() => {}).then(() => setTimeout(imprimir, 200));
  setTimeout(imprimir, 4000);
}
