/* Modelos de partida, escritos para o Lapidare. São pontos de partida: a nutri revisa e adapta antes de usar.
   # título, - lista, **negrito**. {{nome}} {{cpf}} {{data}} {{nutri}} {{crn}} são trocados na hora. */
const o = (c, t, x) => ({ c, t, x });
export const ORIENTACOES = [
  o('Digestão', 'Intestino preso', `# O que ajuda no dia a dia
- Aumente as fibras aos poucos: frutas com casca ou bagaço, feijões, verduras, aveia e linhaça.
- Beba água ao longo do dia. Fibra sem água pode prender mais.
- Reserve um horário tranquilo para ir ao banheiro, de preferência depois de uma refeição, e não segure a vontade.
- Apoie os pés em um banquinho no vaso.
- Movimente-se todos os dias, mesmo que seja uma caminhada curta.
# Me avise se
- Houver sangue nas fezes, dor forte, perda de peso sem explicação ou mudança que não passa.`),
  o('Digestão', 'Refluxo', `# Como comer
- Prefira porções menores e coma devagar.
- Espere de 2 a 3 horas para deitar depois de comer.
- Observe o que piora em você. Os mais comuns são fritura, café, chocolate, menta, álcool, pimenta e bebida com gás. Não precisa cortar tudo.
- Se os sintomas vêm à noite, eleve a cabeceira da cama.
- Evite roupa apertada na cintura depois de comer.
# Procure o médico se
- Tiver dor ou dificuldade para engolir, vômito com sangue, fezes pretas ou emagrecimento sem explicação. Dor no peito é urgência.`),
  o('Digestão', 'Gastrite', `# No prato
- Faça refeições em horários regulares e evite ficar muitas horas sem comer.
- Na fase de dor, prefira preparações simples: cozidos, assados, sopas, arroz, legumes macios, carnes magras.
- Reduza álcool e o que você perceber que irrita. A lista é sua, não é igual para todo mundo.
- Mastigue bem e coma sem pressa.
# Fora do prato
- Não use anti-inflamatório por conta própria.
- Leite não trata gastrite. Pode aliviar na hora e incomodar depois.`),
  o('Digestão', 'Intestino irritável', `# Por onde começar
- Anote por duas semanas o que come, os sintomas, o sono e o estresse. O padrão aparece no papel.
- Coma em horários parecidos e sem pressa.
- Teste a fibra solúvel, como aveia e psyllium, aos poucos.
- Observe cafeína, álcool, fritura e adoçantes terminados em "ol".
# Sobre a dieta com baixo FODMAP
- Ela é temporária e tem fases. Fazemos juntas, para não restringir sem necessidade.`),
  o('Metabolismo', 'Diabetes tipo 2', `# Montando o prato
- Metade do prato com verduras e legumes, um quarto com proteína e um quarto com carboidrato, de preferência integral, com feijão.
- Combine a fruta com iogurte, castanha ou aveia.
- Prefira a fruta inteira ao suco.
- Mantenha horários parecidos, principalmente se usa insulina ou remédio que pode baixar a glicose.
# Movimento
- Uma caminhada depois das refeições ajuda a glicose.
# Atenção
- Tremor, suor frio, confusão ou visão turva podem ser glicose baixa. Siga o que combinamos para corrigir e avise seu médico.`),
  o('Metabolismo', 'Pressão alta', `# Menos sódio, mais sabor
- Reduza o sal aos poucos. O paladar se adapta em algumas semanas.
- Tempere com alho, cebola, limão, ervas e especiarias.
- Diminua temperos prontos, embutidos, macarrão instantâneo e salgadinhos.
- Compare o sódio nos rótulos e escolha o menor.
# O que entra
- Frutas, verduras, feijões, castanhas e laticínios com menos gordura.
- Não use sal com potássio antes de falar comigo: ele não combina com alguns remédios e com problema nos rins.`),
  o('Metabolismo', 'Colesterol alto', `# Trocas que fazem diferença
- Troque parte da gordura de carnes gordas, embutidos, manteiga e frituras por azeite, castanhas, abacate e peixe.
- Coma aveia, feijões e frutas com frequência. A fibra solúvel ajuda a reduzir o LDL.
- Evite produtos com gordura parcialmente hidrogenada.
- Mantenha atividade física regular.
# Importante
- Se o médico prescreveu remédio, a alimentação soma ao tratamento. Ela não substitui.`),
  o('Metabolismo', 'Triglicerídeos altos', `# O que mais pesa
- Reduza bebidas açucaradas, doces e excesso de pães e massas refinadas.
- Evite álcool. Ele aumenta os triglicerídeos com facilidade.
- Coma peixe com frequência.
- Prefira carboidrato com fibra e em porção combinada com proteína e verdura.
- Movimente-se ao longo da semana.
# Atenção
- Dor forte na barriga com vômito pede atendimento de urgência.`),
  o('Metabolismo', 'Gordura no fígado', `# O que ajuda o fígado
- Perder peso devagar, quando há excesso, é o que mais melhora o quadro.
- Corte bebidas açucaradas e reduza ultraprocessados.
- Evite álcool.
- Base do prato: verduras, feijões, frutas, grãos integrais, peixe e azeite.
- Inclua exercício, com treino de força se puder.
# Cuidado
- Chás e suplementos "para o fígado" podem fazer mal. Me mostre antes de usar.`),
  o('Saúde da mulher', 'Síndrome dos ovários policísticos', `# Alimentação que cabe na vida
- Não existe dieta única para SOP. O melhor plano é o que você consegue manter.
- Tenha proteína e fibra em todas as refeições para segurar a fome.
- Prefira carboidratos integrais e feijões, sem cortar o grupo.
- Durma e se movimente com regularidade. Os dois mexem com a insulina.
# Vale lembrar
- Não é preguiça nem falta de força de vontade. O corpo está respondendo de outro jeito, e dá para cuidar disso.`),
  o('Saúde da mulher', 'Menopausa', `# Prioridades desta fase
- Proteína distribuída no dia, para proteger os músculos.
- Fontes de cálcio: leite e derivados, tofu com cálcio, sardinha com espinha, folhas verdes escuras.
- Treino de força.
- Fibras e água para o intestino.
# Fogachos
- Observe se álcool, café, pimenta ou comida muito quente pioram.
# Com você
- O corpo muda, e isso não apaga o que você já construiu. Vamos ajustar sem radicalismo.`),
  o('Saúde da mulher', 'Anemia por falta de ferro', `# Ferro no prato
- Fontes que absorvem melhor: carnes, aves e peixes.
- Fontes vegetais: feijões, lentilha, grão-de-bico, tofu e folhas verdes escuras.
- Junte uma fruta com vitamina C na refeição: laranja, acerola, limão, goiaba.
- Deixe café, chá e leite longe do almoço e do jantar, com cerca de 1 hora de distância.
# Suplemento
- Use só na dose prescrita. Ferro demais também faz mal.
- É preciso descobrir a causa da perda de ferro com o médico.`),
  o('Gestação', 'Enjoo na gravidez', `# Para aliviar
- Coma pouco e com frequência. Estômago vazio costuma piorar.
- Tenha algo seco perto da cama, como biscoito simples ou torrada, para comer antes de levantar.
- Prefira comida fria ou morna, que tem menos cheiro.
- Beba em pequenos goles, entre as refeições.
# Procure atendimento se
- Não conseguir segurar líquidos, urinar pouco ou escuro, tiver tontura ou perder peso.
- Não tome remédio ou chá sem falar com o obstetra.`),
  o('Gestação', 'Azia na gravidez', `# Para aliviar
- Faça refeições pequenas e devagar.
- Beba mais entre as refeições e menos durante.
- Espere de 2 a 3 horas para deitar.
- Reduza fritura, café, chocolate e pimenta se perceber que pioram.
- Durma com a cabeceira elevada e de lado.
# Atenção
- Dor forte no alto da barriga, dor de cabeça intensa ou visão embaçada pedem atendimento na hora.`),
  o('Infantil', 'Introdução alimentar', `# Quando começar
- Por volta dos 6 meses, com os sinais de prontidão: senta com pouco apoio, sustenta a cabeça e mostra interesse pela comida.
- O leite materno continua até os 2 anos ou mais.
# Como oferecer
- Comida de verdade, amassada com garfo ou em pedaços macios e seguros. Não liquidifique.
- Um alimento de cada grupo: cereal ou tubérculo, feijão, carne ou ovo, legumes e verduras.
- Sem açúcar e sem ultraprocessados até os 2 anos. Sem mel antes de 1 ano.
- Respeite a fome. Quem decide quanto come é o bebê.
# Segurança
- Corte uva e tomatinho ao comprido, em quatro. Evite castanha inteira e pipoca. Fique sempre por perto.`),
  o('Infantil', 'Lancheira da semana', `# Uma conta simples
- Uma fruta, um alimento que sustenta, uma proteína e água.
# Ideias
- Banana, pão com queijo e água.
- Uva cortada, bolo simples feito em casa e iogurte.
- Maçã, tapioca com ovo e água.
- Manga, milho cozido e queijo.
# Dicas
- Deixe a criança escolher entre duas opções.
- Use bolsa térmica com gelo para laticínios e ovo.
- Se voltar cheia, não é derrota. É informação para ajustar.`),
  o('Neurodivergência', 'Seletividade alimentar no TEA', `# Antes de tudo
- Seletividade não é birra nem falha de criação. Cheiro, textura, som e cor podem incomodar de verdade.
# Em casa
- Tenha sempre um alimento seguro no prato.
- Ofereça o novo em quantidade mínima, ao lado, sem exigir que coma. Olhar, cheirar e tocar já contam.
- Mude uma coisa por vez: a marca, o corte ou a cor.
- Mantenha horário e lugar previsíveis. Avise antes da transição.
- Evite forçar, esconder comida ou usar doce como prêmio.
# Me avise se
- A lista de alimentos estiver diminuindo, houver engasgo, vômito, perda de peso ou recusa de grupos inteiros.`),
  o('Neurodivergência', 'TDAH e rotina alimentar', `# Quando a fome passa despercebida
- Use alarme para comer e beber água. Lembrar não é obrigação da memória.
- Deixe a comida pronta à vista, na altura dos olhos.
- Tenha de três a cinco lanches repetidos, sem precisar decidir.
- Prepare uma base para dois ou três dias, não para a semana toda.
# Se usa medicação que tira a fome
- Capriche no café da manhã antes do remédio e no jantar, quando a fome volta.
- No meio do dia, pequenas porções que sustentam: iogurte, vitamina, ovo, castanhas.
# Lembrete
- O plano bom é o que funciona no seu dia mais bagunçado.`),
  o('Emagrecimento', 'Usando caneta para emagrecer', `# Comendo com menos fome
- Comece a refeição pela proteína.
- Faça porções pequenas e pare no primeiro sinal de saciedade.
- Beba água em goles ao longo do dia, mesmo sem sede.
- Se der enjoo, evite fritura, cheiro forte e refeição grande.
- Cuide do intestino com frutas, verduras, feijões e água.
# Para não perder músculo
- Treino de força e proteína todos os dias.
# Procure atendimento se
- Tiver vômito que não passa, dor forte na barriga ou sinais de desidratação.
- Não mude a dose por conta própria.`),
  o('Rins', 'Pedra nos rins', `# O que mais protege
- Água ao longo do dia, até a urina ficar bem clara.
- Reduza o sal e os ultraprocessados.
- Não corte o cálcio da comida. Ele ajuda a proteger, junto da refeição.
- Modere carnes e evite vitamina C em dose alta.
- Limão e laranja ajudam.
# Depende do tipo da pedra
- Restrição de oxalato ou de outros alimentos só com exame em mãos.
# Procure atendimento se
- Tiver febre, dor que não passa ou não conseguir urinar.`),
  o('Cozinha', 'Como ler rótulos', `# Três olhadas
- **Lista de ingredientes:** está em ordem de quantidade. O primeiro é o que mais tem.
- **Lupa na frente:** avisa quando há muito açúcar adicionado, gordura saturada ou sódio.
- **Tabela por 100 g:** serve para comparar dois produtos.
# Para lembrar
- Açúcar tem muitos nomes: xarope de glicose, maltodextrina, açúcar invertido.
- "Zero" e "fit" não querem dizer que é melhor para você.
- Nenhum produto precisa ser proibido. O que conta é a frequência.`),
  o('Cozinha', 'Higiene de frutas e verduras', `# Passo a passo
- Lave folha por folha, ou fruta por fruta, em água corrente.
- Deixe de molho em água com hipoclorito próprio para alimentos, na medida e no tempo do rótulo.
- Enxágue e seque bem antes de guardar.
- Guarde em pote limpo, com papel-toalha para as folhas.
# Cuidados
- Vinagre não substitui o hipoclorito.
- Separe tábua e faca de carne crua das de salada.`),
];
export const PRONTUARIO = [
  o('Prontuário', 'Primeira consulta', `# Queixa e objetivo

# História clínica, exames e medicamentos

# História alimentar e rotina

# Avaliação antropométrica

# Diagnóstico nutricional

# Conduta e prescrição dietética

# Orientações dadas e retorno
`),
  o('Prontuário', 'Retorno', `# Evolução desde a última consulta

# Adesão ao plano e dificuldades

# Avaliação antropométrica e exames

# Diagnóstico nutricional

# Ajustes na conduta

# Combinados e próximo retorno
`),
  o('Prontuário', 'Contato depois da consulta', `# Meio e motivo do contato

# Relato da paciente

# Orientação dada

# Próximo passo
`),
];
export const DOCUMENTOS = [
  o('Atestado', 'Atestado de comparecimento', `Atesto, para os devidos fins, que {{nome}}, CPF {{cpf}}, compareceu à consulta de nutrição em {{data}}, das ____ às ____.`),
  o('Atestado', 'Comparecimento de acompanhante', `Declaro, para os devidos fins, que ____________________, CPF ____________________, acompanhou {{nome}} na consulta de nutrição em {{data}}, das ____ às ____.`),
  o('Encaminhamento', 'Encaminhamento', `Encaminho {{nome}} para avaliação com ____________________.
# Motivo

# Informações relevantes

Fico à disposição para trocarmos informações sobre o caso.`),
  o('Receituário', 'Receituário', `# Uso oral

1. ____________________
Quantidade: 
Como usar: 
Por quanto tempo: 

# Orientações
`),
  o('Relatório', 'Relatório nutricional', `# Identificação
{{nome}}, em acompanhamento nutricional desde ____.
# Avaliação e diagnóstico nutricional

# Conduta e evolução

# Conclusão
`),
  o('Relatório', 'Relatório para a escola', `{{nome}} está em acompanhamento nutricional e precisa dos cuidados abaixo no período escolar.
# Alimentos aceitos

# Alimentos ou situações a evitar

# Como ajudar na hora da refeição
- Não forçar a comer.
- Avisar a família sobre recusas ou mudanças.

# Contato
`),
  o('Termo', 'Declaração de acompanhamento', `Declaro que {{nome}}, CPF {{cpf}}, está em acompanhamento nutricional comigo desde ____.`),
];
export const ANAMNESES = [
  o('Anamnese', 'Anamnese geral', `# Motivo da consulta e expectativas

# Doenças, cirurgias e internações

# Histórico familiar

# Medicamentos e suplementos

# Alergias, intolerâncias e aversões

# Histórico de peso e de dietas

# Rotina, trabalho e quem cozinha

# Sono, estresse e atividade física

# Intestino e digestão

# Água, café, álcool e cigarro

# Relação com a comida

# Observações
`),
  o('Anamnese', 'Anamnese infantil com seletividade', `# Quem responde e o que preocupa hoje

# Gestação, nascimento e amamentação

# Introdução alimentar e quando a recusa começou

# Diagnósticos, terapias e medicamentos

# Alimentos seguros, com marca e preparo

# O que já comeu e deixou de comer

# Texturas, cheiros, cores e temperaturas que incomodam

# Como é a hora da refeição: lugar, tela, quem está junto, duração

# Mastigação, engasgos e vômitos

# Intestino e sono

# Crescimento

# O que a família já tentou e como está
`),
  o('Anamnese', 'Histórico familiar', `# Mãe

# Pai

# Irmãos

# Avós

# Hábitos da casa
`),
];
