/**
 * Conteúdo da trilha de teoria. A ordem das aulas é intencional:
 * do semitom às progressões, do ciclo das quintas ao ouvido relativo.
 * Os exemplos de músicas são referências de escuta; os áudios do app são
 * sempre versões sintetizadas originais, não gravações das obras citadas.
 */

export const THEORY_LESSONS = [
  {
    id: 'tons-e-semitons',
    number: 1,
    title: 'Tons, semitons e as 12 notas',
    subtitle: 'A régua que organiza tudo antes de montar qualquer escala.',
    summary: 'Entenda a menor distância entre dois sons e por que Mi–Fá e Si–Dó são especiais.',
    minutes: 6,
    level: 'Iniciante',
    objectives: [
      'Reconhecer as 12 notas que se repetem a cada oitava.',
      'Diferenciar tom de semitom no teclado.',
      'Explicar por que a escala de Dó maior tem exatamente aquelas notas.',
    ],
    sections: [
      {
        id: 'doze-notas',
        title: 'As 12 notas que se repetem',
        html: `
          <p>Na música ocidental, entre uma nota e sua versão mais aguda (uma <strong>oitava</strong> acima) existem <strong>12 sons</strong>. Depois disso, o ciclo recomeça com os mesmos nomes: Dó, Ré, Mi, Fá, Sol, Lá, Si — e as teclas pretas, que são os sustenidos (♯) e bemóis (♭).</p>
          <p>No teclado, as teclas brancas de Dó a Dó formam a escala que você já conhece:</p>
          <div class="note-row" aria-label="Notas de Dó a Dó">
            <span class="note-chip">Dó</span><span class="note-chip ghost">Dó♯</span><span class="note-chip">Ré</span><span class="note-chip ghost">Ré♯</span><span class="note-chip">Mi</span><span class="note-chip">Fá</span><span class="note-chip ghost">Fá♯</span><span class="note-chip">Sol</span><span class="note-chip ghost">Sol♯</span><span class="note-chip">Lá</span><span class="note-chip ghost">Lá♯</span><span class="note-chip">Si</span><span class="note-chip">Dó</span>
          </div>
          <p class="muted">As teclas “fantasma” são as pretas: cada uma é um semitom acima da tecla branca anterior e um semitom abaixo da próxima. Dó♯ e Ré♭ são a mesma tecla com nomes diferentes (enarmonia).</p>
        `,
      },
      {
        id: 'tom-e-semitom',
        title: 'Tom e semitom: passo e passo duplo',
        html: `
          <p><strong>Semitom</strong> é a menor distância entre duas teclas vizinhas, contando as pretas. <strong>Tom</strong> é o dobro: dois semitons.</p>
          <div class="step-ladder" aria-label="Distâncias entre as notas de Dó a Dó">
            <span class="ladder-note">Dó</span><span class="ladder-gap is-tone">tom</span>
            <span class="ladder-note">Ré</span><span class="ladder-gap is-tone">tom</span>
            <span class="ladder-note">Mi</span><span class="ladder-gap is-semitone">semitom</span>
            <span class="ladder-note">Fá</span><span class="ladder-gap is-tone">tom</span>
            <span class="ladder-note">Sol</span><span class="ladder-gap is-tone">tom</span>
            <span class="ladder-note">Lá</span><span class="ladder-gap is-tone">tom</span>
            <span class="ladder-note">Si</span><span class="ladder-gap is-semitone">semitom</span>
            <span class="ladder-note">Dó</span>
          </div>
          <p>Repare onde não há tecla preta: entre <strong>Mi–Fá</strong> e entre <strong>Si–Dó</strong>. Por isso esses dois pares já são semitons. Em todos os outros vizinhos brancos (Dó–Ré, Ré–Mi, Fá–Sol, Sol–Lá, Lá–Si) existe uma tecla preta no meio: é um tom.</p>
          <div class="callout callout-tip">
            <div class="callout-title">Dica de teclado</div>
            <p>Se você andar de tecla em tecla — branca ou preta — estará sempre a um semitom. Para andar um tom, pule uma tecla vizinha.</p>
          </div>
        `,
      },
      {
        id: 'por-que-importa',
        title: 'Por que isso importa',
        html: `
          <p>Toda a teoria ocidental é construída a partir dessa régua. A escala maior de Dó, por exemplo, é uma escolha de onde começar e de quais distâncias usar:</p>
          <p class="formula">Dó <span>→ tom →</span> Ré <span>→ tom →</span> Mi <span>→ semitom →</span> Fá <span>→ tom →</span> Sol <span>→ tom →</span> Lá <span>→ tom →</span> Si <span>→ semitom →</span> Dó</p>
          <p>É essa mesma receita que, na próxima aula, vai permitir construir qualquer escala maior a partir de qualquer nota — e não só de Dó.</p>
        `,
      },
    ],
    songs: [
      {
        title: 'Dó-Ré-Mi',
        artist: 'The Sound of Music (Rodgers & Hammerstein)',
        why: 'A canção ensina literalmente a subir a escala maior, degrau por degrau. Use-a para fixar a sensação de tom e semitom.',
      },
    ],
    quiz: [
      {
        id: 'q1',
        prompt: 'Qual é a menor distância entre duas teclas vizinhas, contando as pretas?',
        options: ['Um semitom', 'Um tom', 'Dois tons', 'Uma terça menor'],
        answer: 0,
        explain: 'Qualquer tecla vizinha — branca ou preta — está a um semitom de distância.',
      },
      {
        id: 'q2',
        prompt: 'Entre Mi e Fá, e entre Si e Dó, existe:',
        options: ['Um tom', 'Um semitom', 'Dois semitons', 'Uma quinta justa'],
        answer: 1,
        explain: 'Esses pares não têm tecla preta no meio; por isso já são semitons.',
      },
      {
        id: 'q3',
        prompt: 'De Dó a Ré existe:',
        options: ['Um semitom', 'Um tom', 'Um tom e meio', 'Uma terça menor'],
        answer: 1,
        explain: 'Entre Dó e Ré há a tecla Dó♯/Ré♭: são dois semitons, ou seja, um tom.',
      },
    ],
  },
  {
    id: 'escala-maior',
    number: 2,
    title: 'A receita da escala maior',
    subtitle: 'Tom, tom, semitom, tom, tom, tom, semitom… e Dó maior deixa de ser um mistério.',
    summary: 'Monte qualquer escala maior com a fórmula T–T–st–T–T–T–st e entenda os graus da escala.',
    minutes: 7,
    level: 'Iniciante',
    objectives: [
      'Aplicar a fórmula T–T–st–T–T–T–st a partir de qualquer nota.',
      'Nomear os graus da escala e a função de cada um.',
      'Reconhecer Sol maior e Fá maior sem decorar uma lista solta.',
    ],
    sections: [
      {
        id: 'formula',
        title: 'A fórmula que funciona em qualquer nota',
        html: `
          <p>A escala maior é uma receita de distâncias. Comece na nota que quiser e siga:</p>
          <p class="formula">tom — tom — semitom — tom — tom — tom — semitom</p>
          <p>Em Dó maior isso produz <strong>Dó Ré Mi Fá Sol Lá Si</strong>. Em Sol maior, a mesma receita obriga o <strong>Fá♯</strong> a aparecer; em Fá maior, aparece o <strong>Si♭</strong>. A escala não é “as teclas brancas”: é a receita aplicada a uma tônica.</p>
          <p>Cada nota recebe um número, chamado <strong>grau</strong>:</p>
          <ul class="clean-list">
            <li><strong>1 · Tônica</strong> — o centro de repouso (Dó).</li>
            <li><strong>2 · Supertônica</strong> — Ré.</li>
            <li><strong>3 · Mediante</strong> — Mi; define o “sorriso” maior.</li>
            <li><strong>4 · Subdominante</strong> — Fá; abre o som.</li>
            <li><strong>5 · Dominante</strong> — Sol; cria movimento e pede para voltar.</li>
            <li><strong>6 · Superdominante</strong> — Lá.</li>
            <li><strong>7 · Sensível</strong> — Si; a um semitom da tônica, puxa para casa.</li>
          </ul>
        `,
      },
      {
        id: 'explorador',
        title: 'Ouça e experimente',
        html: `<p>Troque a tônica e compare o timbre de cada escala. Repare que a receita continua a mesma, mesmo quando as notas mudam.</p>`,
        widget: { type: 'scaleExplorer', config: { defaultRootPc: 0, defaultScaleId: 'major', allowed: ['major'], title: 'Explorador de escala maior' } },
      },
      {
        id: 'sensacao',
        title: 'O que o ouvido percebe',
        html: `
          <p>O <strong>1º grau</strong> soa como “casa”. O <strong>5º grau</strong> é estável, mas não tão conclusivo. O <strong>7º grau</strong> costuma soar como uma pergunta que só se resolve ao subir para a tônica.</p>
          <p>Quando você ouvir uma música em Dó maior, tente cantar a tônica antes de olhar o nome. Depois confira: essa é a mesma habilidade que vamos treinar no laboratório de ouvido relativo.</p>
        `,
      },
    ],
    songs: [
      {
        title: 'Let It Be',
        artist: 'The Beatles',
        why: 'Os versos usam Dó–Sol–Lá m–Fá: todos os acordes nascem das notas de Dó maior. É um exemplo perfeito de como a escala vira harmonia.',
      },
      {
        title: 'With or Without You',
        artist: 'U2',
        why: 'O ciclo Ré–Lá–Si m–Sol vive dentro de Ré maior. Troque a tônica e a mesma sensação de “volta para casa” aparece.',
      },
    ],
    quiz: [
      {
        id: 'q1',
        prompt: 'Qual é a fórmula da escala maior?',
        options: [
          'tom – tom – semitom – tom – tom – tom – semitom',
          'tom – semitom – tom – tom – semitom – tom – tom',
          'tom – tom – semitom – tom – tom – semitom – tom',
          'semitom – tom – tom – tom – semitom – tom – tom',
        ],
        answer: 0,
        explain: 'Essa é a receita que gera a escala maior a partir de qualquer tônica.',
      },
      {
        id: 'q2',
        prompt: 'Qual nota falta para completar Sol maior? Sol – Lá – Si – Dó – Ré – Mi – ___',
        options: ['Fá', 'Fá♯', 'Sol♯', 'Dó♯'],
        answer: 1,
        explain: 'De Mi para Fá♯ há um tom; depois Fá♯–Sol fecha a escala com um semitom.',
      },
      {
        id: 'q3',
        prompt: 'Em Dó maior, qual é o 5º grau (dominante)?',
        options: ['Fá', 'Sol', 'Lá', 'Si'],
        answer: 1,
        explain: 'Contando Dó=1, Ré=2, Mi=3, Fá=4, Sol=5. O 5º grau é Sol.',
      },
    ],
  },
  {
    id: 'escalas-menores',
    number: 3,
    title: 'Escalas menores: três sabores',
    subtitle: 'Natural, harmônica e melódica — e o que muda em cada uma.',
    summary: 'Entenda o relativo menor e as diferenças de som entre as três escalas menores.',
    minutes: 7,
    level: 'Iniciante',
    objectives: [
      'Encontrar o relativo menor de uma tonalidade maior.',
      'Distinguir menor natural, harmônica e melódica pela fórmula e pelo som.',
      'Reconhecer o efeito da 7ª elevada.',
    ],
    sections: [
      {
        id: 'relativo',
        title: 'O relativo menor',
        html: `
          <p>Lá menor tem exatamente as mesmas notas de Dó maior. A diferença é o <strong>centro</strong>: em Dó maior, a tônica é Dó; em Lá menor, é Lá. Por compartilharem as notas, dizemos que Lá menor é o <strong>relativo menor</strong> de Dó maior — e Dó maior é o relativo maior de Lá menor.</p>
          <p>A escala menor natural segue outra receita:</p>
          <p class="formula">tom — semitom — tom — tom — semitom — tom — tom</p>
          <p>Em Lá: <strong>Lá Si Dó Ré Mi Fá Sol</strong>. O 3º, o 6º e o 7º graus ficam abaixados em relação à escala maior.</p>
        `,
      },
      {
        id: 'tres-menores',
        title: 'Natural, harmônica e melódica',
        html: `
          <p><strong>Menor natural:</strong> a receita acima. Som melancólico, sem notas “estranhas”.</p>
          <p><strong>Menor harmônica:</strong> eleva o 7º grau em um semitom. Em Lá menor: <strong>Lá Si Dó Ré Mi Fá Sol♯</strong>. O salto de 1 tom e meio entre Fá e Sol♯ dá aquele ar dramático, “oriental”. É por causa dela que a dominante menor (Mi menor) vira <strong>Mi maior</strong>, criando uma cadência forte.</p>
          <p><strong>Menor melódica:</strong> eleva o 6º e o 7º graus na subida. Em Lá: <strong>Lá Si Dó Ré Mi Fá♯ Sol♯</strong>. Na descida, o mais comum é voltar à menor natural. Ela soa menor, mas com um brilho de jazz.</p>
          <div class="callout callout-tip">
            <div class="callout-title">Ouça a diferença</div>
            <p>No explorador abaixo, toque as três com a mesma tônica. A natural é a mais “contida”; a harmônica, a mais dramática; a melódica, a mais luminosa.</p>
          </div>
        `,
        widget: {
          type: 'scaleExplorer',
          config: {
            defaultRootPc: 9,
            defaultScaleId: 'minorNatural',
            allowed: ['minorNatural', 'minorHarmonic', 'minorMelodic'],
            title: 'As três escalas menores',
          },
        },
      },
      {
        id: 'como-ouvir',
        title: 'Como reconhecer de ouvido',
        html: `
          <p>Não tente decorar as notas uma por uma. Ouça o <strong>sabor</strong>: a terça menor já dá o clima triste; a sétima elevada da harmônica cria um “puxão” mais intenso; a sexta e a sétima elevadas da melódica deixam a linha mais suave.</p>
          <p>Em uma música, a escala menor costuma aparecer na melodia e nos acordes <strong>i</strong>, <strong>iv</strong> e <strong>VI</strong>. Quando você vir um acorde <strong>V maior</strong> (por exemplo, Mi maior em Lá menor), provavelmente há menor harmônica em ação.</p>
        `,
      },
    ],
    songs: [
      {
        title: 'Zombie',
        artist: 'The Cranberries',
        why: 'A progressão Mi m–Dó–Sol–Ré (i–VI–III–VII) é um compasso de escola para o som da escala menor.',
      },
      {
        title: 'Get Lucky',
        artist: 'Daft Punk',
        why: 'O groove em torno de Si m7–Ré–Fá♯ m7–Mi mistura menor com sétima e um toque dórico. É uma forma excelente de ouvir o menor dançante.',
      },
      {
        title: 'Stairway to Heaven',
        artist: 'Led Zeppelin',
        why: 'A base em Lá menor e a escalada dramática mostram a diferença de clima entre trechos naturais e passagens com menor harmônica.',
      },
    ],
    quiz: [
      {
        id: 'q1',
        prompt: 'Qual é o relativo menor de Dó maior?',
        options: ['Lá menor', 'Mi menor', 'Ré menor', 'Sol menor'],
        answer: 0,
        explain: 'O relativo menor fica uma terça menor (3 semitons) abaixo da tônica maior: Dó → Lá.',
      },
      {
        id: 'q2',
        prompt: 'O que a escala menor harmônica faz com o 7º grau?',
        options: ['Abaixa meio tom', 'Eleva meio tom', 'Mantém igual', 'Elimina o 7º grau'],
        answer: 1,
        explain: 'Ela eleva o 7º grau. Em Lá menor, o Sol vira Sol♯, criando uma dominante maior.',
      },
      {
        id: 'q3',
        prompt: 'Qual é a escala menor natural de Lá?',
        options: [
          'Lá – Si – Dó – Ré – Mi – Fá – Sol',
          'Lá – Si – Dó – Ré – Mi – Fá – Sol♯',
          'Lá – Si – Dó♯ – Ré – Mi – Fá – Sol',
          'Lá – Si♭ – Dó – Ré – Mi – Fá – Sol',
        ],
        answer: 0,
        explain: 'A menor natural de Lá usa as mesmas notas de Dó maior: Lá Si Dó Ré Mi Fá Sol.',
      },
      {
        id: 'q4',
        prompt: 'Ouça a escala. Qual sabor menor é este?',
        options: ['Menor natural', 'Menor harmônica', 'Menor melódica', 'Maior'],
        answer: 1,
        sound: { kind: 'scale', scaleId: 'minorHarmonic', rootPc: 9 },
        explain: 'O salto de 1 tom e meio entre Fá e Sol♯ é a marca da menor harmônica.',
      },
    ],
  },
  {
    id: 'intervalos',
    number: 4,
    title: 'Intervalos: a distância entre duas notas',
    subtitle: 'Da segunda menor à oitava — nomes, sensações e exemplos.',
    summary: 'Aprenda a medir e reconhecer intervalos, a base de escalas, acordes e melhores solos.',
    minutes: 8,
    level: 'Iniciante',
    objectives: [
      'Contar semitons e nomear intervalos.',
      'Diferenciar intervalos consonantais e tensos.',
      'Reconhecer alguns intervalos por referências musicais.',
    ],
    sections: [
      {
        id: 'medir',
        title: 'Como medir um intervalo',
        html: `
          <p>Um <strong>intervalo</strong> é a distância entre duas notas. Ele tem um número (segunda, terça, quarta…) e uma qualidade (maior, menor, justa, aumentada, diminuta). O número vem da contagem de letras; a qualidade vem da quantidade de semitons.</p>
          <p>Dois intervalos essenciais para começar:</p>
          <ul class="clean-list">
            <li><strong>3ª maior</strong> (Dó → Mi): 4 semitons; som aberto e luminoso.</li>
            <li><strong>3ª menor</strong> (Dó → Mi♭): 3 semitons; som fechado e melancólico.</li>
          </ul>
          <p>Um intervalo pode ser <strong>melódico</strong> (as notas soam uma depois da outra) ou <strong>harmônico</strong> (as duas soam juntas). O mesmo intervalo muda de impacto conforme o contexto.</p>
        `,
      },
      {
        id: 'explorador',
        title: 'Escute cada intervalo',
        html: `<p>Escolha uma nota de partida e um intervalo. Alterne entre ouvir as notas juntas e em sequência.</p>`,
        widget: { type: 'intervalExplorer', config: {} },
      },
      {
        id: 'tensao',
        title: 'Consonância e tensão',
        html: `
          <p><strong>Quinta justa e oitava</strong> soam muito estáveis. <strong>Terças e sextas</strong> são doces e cheias. <strong>Segundas, sétimas e o trítono</strong> criam tensão e pedem resolução — e é justamente essa tensão que faz a música se mover.</p>
          <p>O <strong>trítono</strong> (6 semitons) divide a oitava exatamente ao meio. Durante séculos foi chamado de “diabolus in musica”; hoje é um dos intervalos mais usados no jazz, no metal e em trilhas de suspense.</p>
          <div class="callout callout-info">
            <div class="callout-title">Âncoras para lembrar</div>
            <p>Quinta justa: tema de Star Wars. Segunda menor: tema de Tubarão. Oitava: “Over the Rainbow”. Trítono: o início de “Maria”, de West Side Story.</p>
          </div>
        `,
      },
    ],
    songs: [
      { title: 'Star Wars (Main Title)', artist: 'John Williams', why: 'O salto inicial é uma quinta justa — estável e poderosa.' },
      { title: 'Jaws — Tema', artist: 'John Williams', why: 'A segunda menor repetida cria a tensão que todo mundo reconhece.' },
      { title: 'Over the Rainbow', artist: 'Judy Garland', why: 'As duas primeiras notas formam uma oitava justa.' },
      { title: 'Maria', artist: 'West Side Story', why: 'O salto inicial é um trítono, o intervalo de 6 semitons.' },
    ],
    quiz: [
      {
        id: 'q1',
        prompt: 'Qual intervalo tem 7 semitons?',
        options: ['Quinta justa', 'Quarta justa', 'Sexta maior', 'Trítono'],
        answer: 0,
        explain: 'A quinta justa tem 7 semitons — por isso é tão estável.',
      },
      {
        id: 'q2',
        prompt: 'De Dó a Fá, qual é o intervalo?',
        options: ['Quarta justa', 'Quinta justa', 'Terça maior', 'Sexta menor'],
        answer: 0,
        explain: 'Dó–Fá tem 5 semitons: uma quarta justa.',
      },
      {
        id: 'q3',
        prompt: 'O trítono tem quantos semitons?',
        options: ['4', '5', '6', '7'],
        answer: 2,
        explain: 'Seis semitons: exatamente metade de uma oitava.',
      },
      {
        id: 'q4',
        prompt: 'Ouça o intervalo harmônico. Qual é?',
        options: ['Terça maior', 'Quinta justa', 'Oitava justa', 'Segunda menor'],
        answer: 1,
        sound: { kind: 'interval', semitones: 7, mode: 'harmonic', rootMidi: 60 },
        explain: 'Dó + Sol: 7 semitons, uma quinta justa.',
      },
    ],
  },
  {
    id: 'acordes',
    number: 5,
    title: 'Acordes: empilhando terças',
    subtitle: 'Tríades, tétrades e o que muda entre maior, menor e sétima.',
    summary: 'Descubra como nascem os acordes, ouça tríades e tétrades e entenda os acordes de uma tonalidade.',
    minutes: 8,
    level: 'Iniciante',
    objectives: [
      'Montar tríades maiores, menores, diminutas e aumentadas.',
      'Entender o que as sétimas acrescentam.',
      'Reconhecer os acordes que pertencem a uma tonalidade.',
    ],
    sections: [
      {
        id: 'triades',
        title: 'Tríades: três notas, duas terças',
        html: `
          <p>Um <strong>acorde</strong> é um conjunto de notas que soam juntas. A tríade mais comum é formada por <strong>tônica, terça e quinta</strong> — ou seja, duas terças empilhadas.</p>
          <ul class="clean-list compact">
            <li><strong>Maior:</strong> 1 3 5 — terça maior (4 semitons) + terça menor (3). Ex.: Dó Mi Sol.</li>
            <li><strong>Menor:</strong> 1 ♭3 5 — terça menor (3) + terça maior (4). Ex.: Dó Mi♭ Sol.</li>
            <li><strong>Diminuto:</strong> 1 ♭3 ♭5 — duas terças menores. Ex.: Dó Mi♭ Sol♭.</li>
            <li><strong>Aumentado:</strong> 1 3 ♯5 — duas terças maiores. Ex.: Dó Mi Sol♯.</li>
          </ul>
          <p>A única diferença entre Dó maior e Dó menor é a terça: Mi vira Mi♭. Uma nota de deslocamento, um clima inteiro de mudança.</p>
        `,
      },
      {
        id: 'explorador',
        title: 'Monte e ouça seus acordes',
        html: `<p>Escolha a fundamental e o tipo de acorde. Alterne entre o acorde “de bloco” e o arpejo.</p>`,
        widget: { type: 'chordExplorer', config: {} },
      },
      {
        id: 'tetrades',
        title: 'Além da tríade: as sétimas',
        html: `
          <p>Acrescentar uma quarta nota uma terça acima da quinta cria as <strong>tétrades</strong>. As mais comuns:</p>
          <ul class="clean-list compact">
            <li><strong>7M (maior com sétima maior):</strong> Dó Mi Sol Si — sofisticado, sonhador.</li>
            <li><strong>m7 (menor com sétima):</strong> Ré Fá Lá Dó — quente, relaxado.</li>
            <li><strong>7 (dominante):</strong> Sol Si Ré Fá — tenso, pede resolução.</li>
          </ul>
          <p>No dia a dia, músicos escrevem <strong>C</strong> para Dó maior, <strong>Cm</strong> para Dó menor, <strong>Cmaj7</strong> ou <strong>C7M</strong> para Dó com sétima maior e <strong>G7</strong> para Sol com sétima dominante. Neste app usamos <strong>Lá m</strong>, <strong>Dó 7M</strong> etc. para facilitar a leitura em português.</p>
        `,
      },
      {
        id: 'dentro-da-tonalidade',
        title: 'Os acordes de uma tonalidade',
        html: `
          <p>Se você montar tríades usando só as notas de Dó maior, cada grau gera um acorde:</p>
          <div class="chord-map">
            <span><b>I</b> Dó</span><span><b>ii</b> Ré m</span><span><b>iii</b> Mi m</span><span><b>IV</b> Fá</span><span><b>V</b> Sol</span><span><b>vi</b> Lá m</span><span><b>vii°</b> Si°</span>
          </div>
          <p>Esses são os sete acordes “naturais” de Dó maior. A maioria das músicas em Dó usa combinações deles. A letra maiúscula indica acorde maior; a minúscula, menor; o °, diminuto.</p>
        `,
      },
    ],
    songs: [
      {
        title: 'Let It Be',
        artist: 'The Beatles',
        why: 'A progressão Dó–Sol–Lá m–Fá percorre os acordes I–V–vi–IV de Dó maior.',
      },
      {
        title: 'Get Lucky',
        artist: 'Daft Punk',
        why: 'Si m7–Ré–Fá♯ m7–Mi: tétrades e tríades em uma das levadas mais reconhecíveis do disco/funk.',
      },
      {
        title: 'Garota de Ipanema',
        artist: 'Tom Jobim e Vinicius de Moraes',
        why: 'A harmonia bossa-novista é rica em acordes com sétima e nona. Ouça como as extensões deixam o som mais “sofisticado”.',
      },
    ],
    quiz: [
      {
        id: 'q1',
        prompt: 'Qual é a diferença entre Dó maior e Dó menor?',
        options: ['A terça: Mi vira Mi♭', 'A quinta diminui', 'A tônica muda', 'O ritmo fica mais lento'],
        answer: 0,
        explain: 'A terça é a nota que define o caráter do acorde: Mi (maior) ou Mi♭ (menor).',
      },
      {
        id: 'q2',
        prompt: 'Qual acorde é formado por Dó, Mi e Sol?',
        options: ['Dó maior', 'Dó menor', 'Dó diminuto', 'Dó com sétima'],
        answer: 0,
        explain: 'Dó–Mi (terça maior) + Mi–Sol (terça menor) formam a tríade maior.',
      },
      {
        id: 'q3',
        prompt: 'Qual é a fórmula da tríade menor?',
        options: ['1 ♭3 5', '1 3 5', '1 3 ♯5', '1 ♭3 ♭5'],
        answer: 0,
        explain: 'A tríade menor tem a terça abaixada em relação à maior.',
      },
      {
        id: 'q4',
        prompt: 'Ouça o acorde. Ele é maior ou menor?',
        options: ['Maior', 'Menor'],
        answer: 1,
        sound: { kind: 'chord', rootPc: 9, quality: 'minor', arpeggio: false },
        explain: 'Lá–Dó–Mi: a terça Lá–Dó é menor (3 semitons), então o acorde é Lá menor.',
      },
    ],
  },
  {
    id: 'progressoes',
    number: 6,
    title: 'Progressões: acordes contando uma história',
    subtitle: 'Tônica, subdominante e dominante — e as sequências que você já ouviu.',
    summary: 'Aprenda as funções dos acordes e reconheça progressões famosas em músicas reais.',
    minutes: 9,
    level: 'Iniciante',
    objectives: [
      'Entender as funções de tônica, subdominante e dominante.',
      'Reconhecer progressões famosas pelos números romanos.',
      'Ouvir tensão e resolução em sequências de acordes.',
    ],
    sections: [
      {
        id: 'funcoes',
        title: 'Três funções, uma viagem',
        html: `
          <p>Em uma tonalidade, os acordes têm papéis:</p>
          <ul class="clean-list">
            <li><strong>Tônica (I):</strong> repouso, chegada, “casa”. Em Dó, é o acorde de Dó.</li>
            <li><strong>Subdominante (IV):</strong> abre o som, dá um passo para fora. Em Dó, é Fá.</li>
            <li><strong>Dominante (V):</strong> cria tensão e pede para voltar à tônica. Em Dó, é Sol.</li>
            <li><strong>Relativo menor (vi):</strong> traz um tom melancólico sem sair da tonalidade. Em Dó, é Lá m.</li>
          </ul>
          <p>Quando você vê <strong>I–V–vi–IV</strong>, está lendo: tônica → dominante → relativo menor → subdominante. As letras minúsculas indicam acordes menores.</p>
        `,
      },
      {
        id: 'explorador',
        title: 'Ouça as progressões mais usadas',
        html: `<p>Escolha uma progressão e uma tonalidade. Os acordes acendem na ordem em que soam.</p>`,
        widget: { type: 'progressionExplorer', config: {} },
      },
      {
        id: 'cadencia',
        title: 'Cadências: a sensação de chegar',
        html: `
          <p>O <strong>V–I</strong> é a cadência mais conclusiva. O <strong>IV–I</strong> soa como um amém, mais suave. E o <strong>V–vi</strong> engana: em vez de resolver na tônica, cai no relativo menor, criando aquele efeito de “suspense”.</p>
          <p>O <strong>ii–V–I</strong> é a cadência preferida do jazz e do samba-jazz. Em Dó, o ii é Ré m (ou Ré m7), o V é Sol (ou Sol 7) e o I é Dó (ou Dó 7M). A sequência Ré m7–Sol 7–Dó 7M é a base de centenas de standards.</p>
        `,
      },
      {
        id: 'com-musicas',
        title: 'Como ouvir isso nas suas músicas',
        html: `
          <p>Escolha uma música do seu gosto, procure os acordes em um site de cifras e tente rotulá-los com números romanos. Não se preocupe se a tonalidade original for diferente de Dó: a relação entre os acordes é a mesma.</p>
          <p>Use a seção <a href="#/musicas">Músicas</a> para buscar um exemplo, ouvir um trecho e brincar de identificar a progressão. A percepção fica mais fácil quando você associa os números à sensação.</p>
          <div class="callout callout-tip">
            <div class="callout-title">Dica</div>
            <p>Toque o baixo do primeiro acorde e cante a tônica. Depois percorra a progressão devagar. O ouvido aprende melhor com repetição lenta do que com pressa.</p>
          </div>
        `,
      },
    ],
    songs: [
      { title: 'Let It Be', artist: 'The Beatles', why: 'I–V–vi–IV (Dó–Sol–Lá m–Fá) nos versos.' },
      { title: 'With or Without You', artist: 'U2', why: 'I–V–vi–IV (Ré–Lá–Si m–Sol) durante quase toda a música.' },
      { title: 'Save Tonight', artist: 'Eagle-Eye Cherry', why: 'vi–IV–I–V (Lá m–Fá–Dó–Sol).' },
      { title: 'Zombie', artist: 'The Cranberries', why: 'i–VI–III–VII (Mi m–Dó–Sol–Ré) — a força do menor.' },
      { title: 'Stand by Me', artist: 'Ben E. King', why: 'I–vi–IV–V (Dó–Lá m–Fá–Sol), o clássico doo-wop.' },
      { title: 'Autumn Leaves', artist: 'standard de jazz', why: 'Contém a célula ii–V–I, base do jazz.' },
    ],
    quiz: [
      {
        id: 'q1',
        prompt: 'Em Dó maior, qual é a progressão I–V–vi–IV?',
        options: ['Dó – Sol – Lá m – Fá', 'Dó – Fá – Sol – Lá m', 'Lá m – Fá – Dó – Sol', 'Dó – Ré m – Mi m – Fá'],
        answer: 0,
        explain: 'I=Dó, V=Sol, vi=Lá m, IV=Fá. É a famosa progressão pop.',
      },
      {
        id: 'q2',
        prompt: 'Para onde a dominante (V) costuma pedir para ir?',
        options: ['Tônica (I)', 'Relativo menor (vi)', 'Subdominante (IV)', 'Sétimo grau (vii°)'],
        answer: 0,
        explain: 'A dominante cria tensão; sua resolução mais natural é a tônica.',
      },
      {
        id: 'q3',
        prompt: 'O que a progressão vi–IV–I–V tem de especial?',
        options: [
          'Começa no relativo menor e só depois chega à tônica',
          'Não tem função de dominante',
          'É formada apenas por acordes menores',
          'Só funciona no modo menor',
        ],
        answer: 0,
        explain: 'Ela começa no relativo menor (vi) e mais tarde resolve na tônica (I), criando uma sensação de “volta para casa” mais demorada.',
      },
      {
        id: 'q4',
        prompt: 'Ouça a progressão em Dó maior. Qual sequência é esta?',
        options: ['I–V–vi–IV', 'I–IV–V–I', 'ii–V–I', 'i–VI–III–VII'],
        answer: 0,
        sound: { kind: 'progression', progressionId: 'pop', rootPc: 0 },
        explain: 'Dó–Sol–Lá m–Fá: I–V–vi–IV.',
      },
    ],
  },
  {
    id: 'ciclo-das-quintas',
    number: 7,
    title: 'O ciclo das quintas',
    subtitle: 'O mapa que conecta tons, armaduras e a roda Camelot dos DJs.',
    summary: 'Use o ciclo para entender armaduras, relativos menores e a lógica por trás da roda Camelot.',
    minutes: 8,
    level: 'Iniciante',
    objectives: [
      'Percorrer o ciclo das quintas nos dois sentidos.',
      'Relacionar cada tonalidade maior ao seu relativo menor.',
      'Associar o ciclo das quintas à roda Camelot.',
    ],
    sections: [
      {
        id: 'subindo',
        title: 'Subindo de quinta em quinta',
        html: `
          <p>Comece em Dó maior e suba uma <strong>quinta justa</strong> (7 semitons): chega a Sol maior. Suba outra quinta: Ré maior. Depois Lá, Mi, Si, Fá♯ e Dó♯. A cada passo, a escala ganha um sustenido novo.</p>
          <p>No sentido oposto, desça uma quinta: Dó → Fá → Si♭ → Mi♭ → Lá♭ → Ré♭ → Sol♭. Cada passo adiciona um bemol.</p>
          <p>O ciclo é uma forma de organizar as 12 tonalidades maiores. Como cada passo é uma quinta, tonalidades vizinhas compartilham quase todas as notas — por isso soam bem juntas.</p>
        `,
      },
      {
        id: 'roda',
        title: 'A roda interativa',
        html: `<p>Clique em uma tonalidade para ouvir o acorde da tônica, ver a armadura e conhecer o relativo menor. O botão “Modo DJ” troca para a leitura Camelot.</p>`,
        widget: { type: 'circleExplorer', config: {} },
      },
      {
        id: 'relativos',
        title: 'Maiores e menores no mesmo lugar',
        html: `
          <p>Cada tonalidade maior tem um <strong>relativo menor</strong> que usa as mesmas notas, começando uma terça menor abaixo. Dó maior e Lá menor, Sol maior e Mi menor, Fá maior e Ré menor.</p>
          <p>No ciclo, uma boa forma de lembrar é: o relativo menor fica “escondido” entre a tonalidade e a anterior. Ou simplesmente conte 3 semitons abaixo da tônica maior.</p>
        `,
      },
      {
        id: 'camelot',
        title: 'Do ciclo para a cabine',
        html: `
          <p>A <strong>roda Camelot</strong>, usada por DJs, é o ciclo das quintas renomeado. Em vez de “Dó maior” e “Sol maior”, temos <strong>8B</strong> e <strong>9B</strong>. O número indica a posição no ciclo; a letra indica o modo: <strong>B</strong> para maior, <strong>A</strong> para menor.</p>
          <p>Assim, <strong>8B = Dó maior</strong> e <strong>8A = Lá menor</strong>. Misturar 8A com 9A (Lá menor → Mi menor) é caminhar uma quinta no ciclo; 8B com 8A é trocar entre maior e relativo menor. Essas são as bases da mixagem harmônica.</p>
          <p><a class="btn btn-secondary btn-sm" href="#/dj/camelot">${'Abrir a roda Camelot'}</a></p>
        `,
      },
    ],
    songs: [
      { title: 'Autumn Leaves', artist: 'standard de jazz', why: 'A harmonia caminha por regiões do ciclo das quintas, com ii–V–I em torno do relativo maior e do menor.' },
      { title: 'All the Things You Are', artist: 'Jerome Kern', why: 'Clássico exemplo de harmonia que percorre o ciclo das quintas em várias tonalidades.' },
      { title: 'Let It Be', artist: 'The Beatles', why: 'Dó, Sol, Lá m e Fá são vizinhos no ciclo; ouça como a progressão “caminha” por perto.' },
    ],
    quiz: [
      {
        id: 'q1',
        prompt: 'Qual é a próxima tonalidade maior no sentido horário (subindo uma quinta) depois de Ré maior?',
        options: ['Lá maior', 'Sol maior', 'Mi maior', 'Si maior'],
        answer: 0,
        explain: 'Ré → Lá é uma quinta justa acima.',
      },
      {
        id: 'q2',
        prompt: 'Qual tonalidade maior tem 3 bemóis?',
        options: ['Mi♭ maior', 'Si♭ maior', 'Lá♭ maior', 'Fá maior'],
        answer: 0,
        explain: 'Mi♭ maior tem Si♭, Mi♭ e Lá♭ na armadura.',
      },
      {
        id: 'q3',
        prompt: 'Qual é o relativo menor de Sol maior?',
        options: ['Mi menor', 'Si menor', 'Ré menor', 'Lá menor'],
        answer: 0,
        explain: 'Uma terça menor abaixo de Sol: Mi. Mi menor usa as mesmas notas de Sol maior.',
      },
      {
        id: 'q4',
        prompt: 'Na roda Camelot, 8B corresponde a:',
        options: ['Dó maior', 'Lá menor', 'Sol maior', 'Fá maior'],
        answer: 0,
        explain: '8B = Dó maior; 8A = Lá menor.',
      },
    ],
  },
  {
    id: 'perceber-notas',
    number: 8,
    title: 'Ouvido relativo: percebendo notas',
    subtitle: 'Encontre a tônica e reconheça graus da escala — sem ouvido absoluto.',
    summary: 'Treine a percepção de notas pela relação entre elas, com solfège e um laboratório interativo.',
    minutes: 10,
    level: 'Intermediário',
    objectives: [
      'Entender a diferença entre ouvido absoluto e relativo.',
      'Reconhecer os graus 1, 3 e 5 pelo som.',
      'Praticar com um laboratório que toca uma tríade e uma nota-alvo.',
    ],
    sections: [
      {
        id: 'absoluto-relativo',
        title: 'Absoluto × relativo',
        html: `
          <p><strong>Ouvido absoluto</strong> é reconhecer a frequência exata de um som: saber que aquela nota é Fá♯ sem referência. É raro e não é necessário para tocar, compor ou mixar bem.</p>
          <p><strong>Ouvido relativo</strong> é perceber a relação entre as notas: “essa nota está meio tom acima da terça”, “esse acorde é o relativo menor”, “a música voltou para casa”. É treinável e é o que músicos usam o tempo todo.</p>
          <p>Neste app, o objetivo é o ouvido relativo. Trabalhamos com uma escala de referência e com a tônica como “casa”.</p>
        `,
      },
      {
        id: 'solfège',
        title: 'Solfège: Dó, Ré, Mi…',
        html: `
          <p>O <strong>solfège</strong> dá nomes aos graus da escala: Dó (1), Ré (2), Mi (3), Fá (4), Sol (5), Lá (6), Si (7). Em Dó maior, os nomes coincidem com as notas. Em Sol maior, o “Dó” do solfège (o 1º grau) é a nota Sol; por isso dizemos que o solfège é <strong>móvel</strong>.</p>
          <p>A canção “Dó-Ré-Mi”, de The Sound of Music, popularizou essas sílabas. Cantar os graus enquanto ouve é uma das técnicas mais eficientes para desenvolver o ouvido relativo.</p>
          <div class="callout callout-info">
            <div class="callout-title">Como praticar</div>
            <p>Toque a tríade de Dó maior e depois uma nota. Cante o grau antes de responder. Com o tempo, você vai reconhecer o 3º e o 5º quase instantaneamente — e depois os graus 2, 4, 6 e 7.</p>
          </div>
        `,
      },
      {
        id: 'laboratorio',
        title: 'Laboratório de graus',
        html: `<p>A tônica de Dó maior é tocada em tríade. Depois soa uma nota da escala: identifique qual grau ela é. Comece no modo “Essenciais” e aumente quando acertar com folga.</p>`,
        widget: { type: 'degreeTrainer', config: {} },
      },
      {
        id: 'taticas',
        title: 'Táticas para ouvir melhor',
        html: `
          <ul class="clean-list">
            <li><strong>Ancore na tônica:</strong> cante Dó (ou a tônica da vez) antes de ouvir a nota-alvo.</li>
            <li><strong>Compare com a terça e a quinta:</strong> são os graus mais fáceis de sentir.</li>
            <li><strong>Associe à letra da música:</strong> a melodia de uma canção ajuda a “guardar” o som de cada grau.</li>
            <li><strong>Repita devagar:</strong> cinco minutos por dia valem mais do que uma hora no domingo.</li>
          </ul>
        `,
      },
    ],
    songs: [
      { title: 'Dó-Ré-Mi', artist: 'The Sound of Music (Rodgers & Hammerstein)', why: 'A letra transforma os graus da escala em sílabas e melodias fáceis de lembrar.' },
    ],
    quiz: [
      {
        id: 'q1',
        prompt: 'Ouvido relativo é a capacidade de:',
        options: [
          'Reconhecer notas pela relação entre elas',
          'Reconhecer a frequência exata de qualquer som sem referência',
          'Ler partituras muito rápido',
          'Manter o tempo sem metrônomo',
        ],
        answer: 0,
        explain: 'O ouvido relativo trabalha com proporções e relações entre sons; não exige reconhecer a frequência absoluta.',
      },
      {
        id: 'q2',
        prompt: 'Em Dó maior, qual grau é Mi?',
        options: ['3º grau (mediante)', '2º grau (supertônica)', '4º grau (subdominante)', '5º grau (dominante)'],
        answer: 0,
        explain: 'Dó=1, Ré=2, Mi=3: a mediante.',
      },
      {
        id: 'q3',
        prompt: 'Qual é a função da tônica?',
        options: ['Centro de repouso', 'Criar tensão máxima', 'Acelerar o andamento', 'Substituir a bateria'],
        answer: 0,
        explain: 'A tônica é o centro de gravidade da tonalidade — a sensação de “casa”.',
      },
      {
        id: 'q4',
        prompt: 'Ouça a tríade de Dó maior e, em seguida, uma nota. Qual grau é essa nota?',
        options: ['1º (Dó)', '3º (Mi)', '5º (Sol)', '7º (Si)'],
        answer: 2,
        sound: { kind: 'degree', rootPc: 0, scaleId: 'major', degree: 4 },
        explain: 'A nota é Sol, o 5º grau (dominante) de Dó maior.',
      },
    ],
  },
  {
    id: 'outras-escalas',
    number: 9,
    title: 'Diferentes escalas e modos',
    subtitle: 'Pentatônicas, blues e os modos gregos que mudam a cor da música.',
    summary: 'Explore pentatônicas, blues e modos gregos com exemplos de músicas e um laboratório de sons.',
    minutes: 9,
    level: 'Intermediário',
    objectives: [
      'Reconhecer pentatônicas e a escala blues.',
      'Entender como os modos gregos nascem da escala maior.',
      'Associar cada cor a um clima e a exemplos de músicas.',
    ],
    sections: [
      {
        id: 'pentatonicas',
        title: 'Pentatônicas e blues: menos notas, mais liberdade',
        html: `
          <p>A <strong>pentatônica maior</strong> pega os graus 1, 2, 3, 5 e 6 da escala maior. Em Dó: Dó Ré Mi Sol Lá. É muito difícil soar “errado” com ela.</p>
          <p>A <strong>pentatônica menor</strong> pega 1, ♭3, 4, 5 e ♭7. Em Lá: Lá Dó Ré Mi Sol. É a base de incontáveis solos de rock e blues.</p>
          <p>A <strong>escala blues</strong> acrescenta a <strong>blue note</strong> (♭5) entre a quarta e a quinta: Lá Dó Ré Mi♭ Mi Sol. Essa nota “entre” as notas diatônicas é o tempero expressivo do blues.</p>
        `,
        widget: {
          type: 'scaleExplorer',
          config: {
            defaultRootPc: 9,
            defaultScaleId: 'blues',
            allowed: ['pentatonicMajor', 'pentatonicMinor', 'blues'],
            title: 'Pentatônicas e blues',
          },
        },
      },
      {
        id: 'modos',
        title: 'Modos gregos: a mesma escala, outro ponto de partida',
        html: `
          <p>Os <strong>modos gregos</strong> usam as notas da escala maior, mas escolhem outra nota como centro. Toque Dó maior começando em Ré e você tem o <strong>Dórico</strong>: maior? Não — é menor com uma 6ª maior. Comece em Mi e tem o <strong>Frígio</strong>, com sua 2ª menor espanhola. Em Fá, o <strong>Lídio</strong>, com a 4ª aumentada. Em Sol, o <strong>Mixolídio</strong>, um maior com 7ª abaixada. Em Lá, o <strong>Eólio</strong> (menor natural). Em Si, o <strong>Lócrio</strong>, instável.</p>
          <p>Uma forma de organizar a “temperatura” emocional é: Lídio (mais luminoso) → Jônio (maior) → Mixolídio → Dórico → Eólio (menor) → Frígio → Lócrio (mais escuro).</p>
        `,
        widget: {
          type: 'scaleExplorer',
          config: {
            defaultRootPc: 2,
            defaultScaleId: 'dorian',
            allowed: ['major', 'dorian', 'phrygian', 'lydian', 'mixolydian', 'aeolian', 'locrian'],
            title: 'Laboratório de modos',
          },
        },
      },
      {
        id: 'escolher',
        title: 'Qual escala usar?',
        html: `
          <p>Não existe “melhor escala”, existe <strong>cor</strong>. Se a música pede leveza, a pentatônica maior resolve. Se pede atitude, a pentatônica menor ou o blues. Se pede mistério, o Frígio ou o Lócrio. Se pede sonho, o Lídio. Se pede um menor que groove, o Dórico.</p>
          <p>O ouvido aprende pelo contraste. Ouça as escalas em sequência, cante a tônica e perceba qual nota muda o clima. Depois, leve essa pergunta para as músicas que você gosta: “que cor tem essa melodia?”.</p>
        `,
      },
    ],
    songs: [
      { title: 'So What', artist: 'Miles Davis', why: 'O clássico do jazz modal, construído sobre Dórico (D e Mi♭ dórico).' },
      { title: 'Get Lucky', artist: 'Daft Punk', why: 'O clima de Si dórico aparece na mistura de menor com 6ª maior e groove.' },
      { title: 'Scarborough Fair', artist: 'folk tradicional', why: 'Exemplo clássico de sonoridade dórica.' },
      { title: 'Sweet Home Alabama', artist: 'Lynyrd Skynyrd', why: 'O famoso riff em Ré mixolídio.' },
      { title: 'The Simpsons Theme', artist: 'Danny Elfman', why: 'O tema traz uma sonoridade lídia bem reconhecível.' },
      { title: 'The Thrill Is Gone', artist: 'B.B. King', why: 'O blues em sua forma mais expressiva — ouça a blue note.' },
    ],
    quiz: [
      {
        id: 'q1',
        prompt: 'Qual modo é uma escala maior com o 7º grau abaixado?',
        options: ['Mixolídio', 'Dórico', 'Lídio', 'Frígio'],
        answer: 0,
        explain: 'O Mixolídio mantém a 3ª maior, mas abaixa a 7ª: som de rock/blues.',
      },
      {
        id: 'q2',
        prompt: 'Qual é a pentatônica menor de Lá?',
        options: ['Lá – Dó – Ré – Mi – Sol', 'Lá – Si – Dó – Ré – Mi', 'Lá – Dó – Ré – Fá – Sol', 'Lá – Si♭ – Dó – Ré – Fá'],
        answer: 0,
        explain: 'Lá menor pentatônica: Lá, Dó (♭3), Ré (4), Mi (5), Sol (♭7).',
      },
      {
        id: 'q3',
        prompt: 'Qual nota é a “blue note” acrescentada à pentatônica menor?',
        options: ['♭5', '♭3', '♭7', '♯4'],
        answer: 0,
        explain: 'A quinta diminuta (♭5) entre a quarta e a quinta é a blue note.',
      },
      {
        id: 'q4',
        prompt: 'O modo dórico é menor, mas tem qual nota característica?',
        options: ['6ª maior', '2ª menor', '7ª maior', '4ª aumentada'],
        answer: 0,
        explain: 'O Dórico é menor com 6ª maior — é o que dá aquele brilho “moderno”.',
      },
      {
        id: 'q5',
        prompt: 'Ouça a escala. Qual é?',
        options: ['Pentatônica maior', 'Pentatônica menor', 'Escala blues', 'Lídio'],
        answer: 2,
        sound: { kind: 'scale', scaleId: 'blues', rootPc: 9 },
        explain: 'Lá blues: Lá Dó Ré Mi♭ Mi Sol — a blue note aparece entre Ré e Mi.',
      },
    ],
  },
];

export const THEORY_BY_ID = Object.fromEntries(THEORY_LESSONS.map((l) => [l.id, l]));

export const TIPS = [
  'Antes de treinar, ajuste o volume em um nível confortável. Ouvido cansado aprende menos — e fones muito altos escondem diferenças.',
  'No treino de faixas, comece por A e depois B. O cérebro percebe melhor a diferença quando tem uma referência imediata.',
  'Grave você mesmo cantando a tônica de uma música. Depois confira no piano se acertou. Esse é um teste simples de ouvido relativo.',
  'A quinta justa (7 semitons) é o “esqueleto” de quase tudo. Ouça o tema de Star Wars e tente reproduzir o salto.',
  'Não troque de faixa toda hora. Fique alguns minutos na mesma faixa e brinque com realce e corte para ensinar o ouvido a reconhecê-la.',
  'Use o ciclo das quintas como bússola: tonalidades vizinhas compartilham quase todas as notas e costumam combinar melhor.',
  'No Camelot, comece pelo mesmo número ou pelo vizinho ±1. Depois experimente o relativo maior/menor.',
  'Ao analisar uma música, a estimativa de BPM e tom é um ponto de partida. Confie no ouvido para decidir a transição.',
];

export function nextLessonId(lessonId) {
  const idx = THEORY_LESSONS.findIndex((l) => l.id === lessonId);
  if (idx < 0 || idx >= THEORY_LESSONS.length - 1) return null;
  return THEORY_LESSONS[idx + 1].id;
}

export function prevLessonId(lessonId) {
  const idx = THEORY_LESSONS.findIndex((l) => l.id === lessonId);
  if (idx <= 0) return null;
  return THEORY_LESSONS[idx - 1].id;
}
