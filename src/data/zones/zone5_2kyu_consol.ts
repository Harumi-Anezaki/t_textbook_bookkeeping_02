import type { TopicNodeData } from '../../types/curriculum';
import { NODE_COORDINATES, GOLDEN_PATH_ORDER } from '../../constants/mapZones';

export const ZONE5_2KYU_CONSOL_NODES: TopicNodeData[] = [
  // =========================================================================
  // N26: 本支店会計（本店勘定と支店勘定・未達事項・内部利益・本支店合併）
  // =========================================================================
  {
    id: 'N26',
    zoneId: 'zone5',
    stepPhase: 5,
    goldenOrder: GOLDEN_PATH_ORDER.indexOf('N26') + 1,
    level: '2級商業',
    primaryElement: 'asset',
    position: NODE_COORDINATES['N26'],
    landmarkIcon: '🏪',
    title: '本支店会計と内部利益',
    catchphrase: '本店勘定と支店勘定は「鏡」の関係！トランシーバーで未達を揃え、内部利益を消して合体せよ',
    importance: 'A',
    estimatedMinutes: 35,
    examRevision2027: {
      status: 'unchanged',
      badgeText: '2027改定 変更なし（第2問・第3問頻出）',
      detailNote:
        '2027年4月以降も2級範囲として出題されます。未達整理と原価加算率による繰延内部利益の計算が定番です。',
    },
    relatedEdges: [
      { targetId: 'N25', label: '8桁精算表から本支店合併精算表へ', kind: 'prerequisite' },
      { targetId: 'N27', label: '同一会社の本支店→別会社の親子連結へ', kind: 'flow' },
      { targetId: 'N36', label: '本社・工場の勘定連絡と双子の仕組み', kind: 'contrast' },
    ],
    storyIntro: [
      {
        speaker: 'アオハル社長',
        avatar: '🧑‍💼',
        text: '渋谷本店が大ヒット！ついに大阪支店をオープンしたぞ。ところが決算で「本店の帳簿にある支店勘定」と「支店の帳簿にある本店勘定」の金額がズレているんだ！',
        highlightWord: '金額がズレている',
      },
      {
        speaker: 'マキ先輩',
        avatar: '👩‍🏫',
        text: 'それは「未達事項」があるから！本店が現金や商品を送っても、決算日までに支店へ届いていないと、片方しか記帳されていない状態になるの。',
        highlightWord: '未達事項',
      },
      {
        speaker: 'アオハル社長',
        avatar: '🧑‍💼',
        text: 'しかも本店から支店へ「原価10万円のスニーカーを12万円で送付」していた場合、会社全体で見たらただの棚移動なのに、2万円だけ儲かったように見えちゃうぞ！？',
      },
      {
        speaker: 'マキ先輩',
        avatar: '👩‍🏫',
        text: '大正解！その身内の水増し利益が「内部利益」。外部のお客さんに売れていない支店期末在庫の分は「繰延内部利益」としてしっかり控除して合体させるのよ！',
        highlightWord: '繰延内部利益',
      },
    ],
    ponchie: {
      kind: 'actor-flow',
      title: '本店⇄支店トランシーバー未達＆内部利益コントロール図',
      subtitle: '未達は「連絡を受け取ったつもりで相手側」が仕訳！最後に鏡勘定と内部利益を消す',
      actors: [
        { id: 'hq', label: '渋谷本店', roleIcon: '🏢', sub: '資産側の「支店」勘定を持つ' },
        { id: 'transit', label: '未達・配送中ゾーン', roleIcon: '📡', sub: '決算日に片側だけ未記帳' },
        { id: 'branch', label: '大阪支店', roleIcon: '🏪', sub: '資本側の「本店」勘定を持つ' },
        { id: 'merged', label: '本支店合併 B/S・P/L', roleIcon: '📊', sub: '内部取引と鏡勘定がゼロに！' },
      ],
      flows: [
        {
          from: 'hq',
          to: 'branch',
          label: '① 現金送金 ¥50,000（本店済・支店未達）',
          kind: 'money',
          element: 'asset',
          journalHint: '支店側で処理: (借) 現金 50,000 / (貸) 本店 50,000',
        },
        {
          from: 'hq',
          to: 'transit',
          label: '② 商品発送 ¥120,000（原価100,000＋内部利益20%）',
          kind: 'goods',
          element: 'revenue',
          journalHint: '本店は「支店へ売上」済。支店未達なら支店側: (借) 本店より仕入 120,000 / (貸) 本店 120,000',
        },
        {
          from: 'branch',
          to: 'hq',
          label: '③ 支店が本店買掛金を立替払 ¥30,000（支店済・本店未達）',
          kind: 'document',
          element: 'liability',
          journalHint: '本店側で処理: (借) 買掛金 30,000 / (貸) 支店 30,000',
        },
        {
          from: 'transit',
          to: 'merged',
          label: '④ 合併消去：本店・支店／支店へ売上・本店より仕入＋繰延内部利益',
          kind: 'journal',
          element: 'equity',
          journalHint: '鏡勘定と内部売買を相殺し、期末在庫の内部利益を「繰延内部利益繰入 / 繰延内部利益」で控除',
        },
      ],
      takeaway: '「本店」と「支店」は金額が必ず一致する鏡勘定！未達を「まだ記帳していない側」で補正してから合体・相殺する。',
    },
    coreSummaryPoints: [
      '照合勘定の鏡関係：本店帳簿の「支店（借方残）」と支店帳簿の「本店（貸方残）」は、未達事項整理後に必ず同額になり合併時に相殺消去する。',
      '内部取引の相殺：本店「支店へ売上（収益）」と支店「本店より仕入（費用）」も必ず同額になり、合併P/L上で相殺消去する。',
      '未達事項の鉄則：「取引を行った側」は記帳済みなので、「連絡を受け取っていない側」の仕訳だけを行う。',
      '内部利益の計算ワナ：「売価（送付価額）の20%」なら送付価額×0.2だが、「原価に20%加算（利益付加率20%）」なら 送付価額 × 0.2 ÷ 1.2 で計算する！',
      '繰延内部利益の決算処理：期首分は「繰延内部利益 / 繰延内部利益戻入（＋利益）」、期末分は「繰延内部利益繰入（−利益） / 繰延内部利益（B/S商品から控除）」。',
    ],
    interactiveLab: {
      type: 'journal-pad',
      title: '本支店会計：未達事項整理〜合併消去・内部利益ラボ',
      scenario:
        'アオハル商店（渋谷本店・大阪支店）の決算整理前残高：本店帳簿の「支店」¥380,000、支店帳簿の「本店」¥180,000。「支店へ売上」¥500,000、「本店より仕入」¥380,000。期首繰延内部利益 ¥10,000。以下のステップ1〜6を順番に仕訳して、鏡勘定（¥350,000）と内部売上仕入（¥500,000）をピタリと一致させよう！',
      showFiveBoxLive: false,
      tasks: [
        {
          id: 'n26-t1',
          prompt: '【未達①】本店は支店へ現金 ¥50,000 を送金したが、決算日時点で支店に未達であった（支店の仕訳）。',
          hintAccounts: ['現金', '本店'],
          answer: {
            debits: [{ account: '現金', amount: 50000 }],
            credits: [{ account: '本店', amount: 50000 }],
          },
          explanation: '本店は送金時に(借)支店/(貸)現金 50,000を記帳済み。未達を受け取る支店側で(借)現金/(貸)本店を切ります。これで支店帳簿の「本店」が 180,000＋50,000＝230,000 になります。',
        },
        {
          id: 'n26-t2',
          prompt: '【未達②】支店は本店の買掛金 ¥30,000 を現金で立て替え払いしたが、本店へ未通知であった（本店の仕訳）。',
          hintAccounts: ['買掛金', '支店'],
          answer: {
            debits: [{ account: '買掛金', amount: 30000 }],
            credits: [{ account: '支店', amount: 30000 }],
          },
          explanation: '支店は支払時に(借)本店/(貸)現金 30,000を記帳済み。通知を受け取る本店側で(借)買掛金/(貸)支店を切ります。これで本店帳簿の「支店」が 380,000−30,000＝350,000 になります！',
        },
        {
          id: 'n26-t3',
          prompt: '【未達③】本店は原価 ¥100,000 の商品に20%の利益を加算（¥120,000）して支店へ発送したが、支店に未達であった（支店の仕訳）。',
          hintAccounts: ['本店より仕入', '本店'],
          answer: {
            debits: [{ account: '本店より仕入', amount: 120000 }],
            credits: [{ account: '本店', amount: 120000 }],
          },
          explanation: '本店は発送時に(借)支店 120,000/(貸)支店へ売上 120,000 を記帳済み。支店側で(借)本店より仕入 120,000/(貸)本店 120,000を計上すると、支店帳簿の「本店」も 230,000＋120,000＝350,000、「本店より仕入」も 380,000＋120,000＝500,000 となり完全に鏡が一致します！',
        },
        {
          id: 'n26-t4',
          prompt: '【合併相殺】未達整理後の照合勘定「本店」「支店」が各 ¥350,000、内部売買「支店へ売上」「本店より仕入」が各 ¥500,000 となった場合の合併相殺仕訳を入力せよ。',
          hintAccounts: ['本店', '支店へ売上', '支店', '本店より仕入'],
          answer: {
            debits: [
              { account: '本店', amount: 350000 },
              { account: '支店へ売上', amount: 500000 },
            ],
            credits: [
              { account: '支店', amount: 350000 },
              { account: '本店より仕入', amount: 500000 },
            ],
          },
          explanation: '貸方残の「本店」と「支店へ売上」を借方で消し、借方残の「支店」と「本店より仕入」を貸方で消すことで、合算財務諸表から内部勘定が一掃されます！',
        },
        {
          id: 'n26-t5',
          prompt: '【内部利益①】期首商品に含まれていた繰延内部利益 ¥10,000 を当期実現として戻し入れる仕訳を入力せよ。',
          hintAccounts: ['繰延内部利益', '繰延内部利益戻入'],
          answer: {
            debits: [{ account: '繰延内部利益', amount: 10000 }],
            credits: [{ account: '繰延内部利益戻入', amount: 10000 }],
          },
          explanation: '前期末に繰り延べた内部利益¥10,000は当期に外部へ販売されたとみなすため、繰延内部利益を取り崩して「繰延内部利益戻入」（収益・P/Lプラス）にします。',
        },
        {
          id: 'n26-t6',
          prompt: '【内部利益②】支店の期末商品棚卸高 ¥100,000 のうち、本店から仕入れた分が ¥72,000（原価に20%加算、未達商品含む）ある。期末の繰延内部利益繰入仕訳を入力せよ。',
          hintAccounts: ['繰延内部利益繰入', '繰延内部利益'],
          answer: {
            debits: [{ account: '繰延内部利益繰入', amount: 12000 }],
            credits: [{ account: '繰延内部利益', amount: 12000 }],
          },
          explanation: '原価に20%加算なので、内部利益＝ 72,000 × 0.2 ÷ 1.2 ＝ 12,000円！外部仕入分（28,000円）には内部利益がない点にも注意しましょう。',
        },
      ],
    },
    miniDrills: [
      {
        id: 'n26-d1',
        prompt: '支店が本店の売掛金 ¥80,000 を現金で回収したが、決算日までに本店へ通知が届いていない。本店側で行う未達事項の整理仕訳を入力せよ。',
        kind: 'journal',
        journalAnswer: {
          debits: [{ account: '支店', amount: 80000 }],
          credits: [{ account: '売掛金', amount: 80000 }],
        },
        explanation: '支店は回収時に(借)現金/(貸)本店 80,000を記帳済み。本店はまだ「売掛金」が消えていないため、(借)支店 80,000 / (貸)売掛金 80,000 を切って支店勘定と売掛金を修正します。',
      },
      {
        id: 'n26-d2',
        prompt: '支店の期末商品棚卸高 ¥200,000 のうち、本店から仕入れた分は ¥150,000 である。本店は常に原価に25%の利益を加算して支店へ送付している場合、期末に計上すべき繰延内部利益はいくらか？',
        kind: 'numeric',
        numericAnswer: 30000,
        unit: '円',
        explanation: '原価を100%とすると送付価額は125%（1.25）。よって内部利益＝ ¥150,000 × (0.25 ÷ 1.25) ＝ ¥30,000 です。「150,000×0.25＝37,500」とするひっかけに注意！',
      },
      {
        id: 'n26-d3',
        prompt: '上記で求めた期末内部利益 ¥30,000 を繰り延べる決算整理仕訳を入力せよ。',
        kind: 'journal',
        journalAnswer: {
          debits: [{ account: '繰延内部利益繰入', amount: 30000 }],
          credits: [{ account: '繰延内部利益', amount: 30000 }],
        },
        explanation: '期末の未実現内部利益は「繰延内部利益繰入（費用扱い・P/Lマイナス）」で計上し、相手勘定の「繰延内部利益」は合併B/Sの商品から直接控除します。',
      },
      {
        id: 'n26-d4',
        prompt: '本支店合併財務諸表を作成するとき、本店のB/S・P/Lから必ず相殺消去される（残らない）勘定の組合せとして正しいものはどれか？',
        kind: 'choice',
        choices: [
          '本店・支店・支店へ売上・本店より仕入',
          '繰越商品・繰延内部利益戻入・繰延内部利益繰入',
          '本店・支店・未払法人税等・繰延内部利益',
          '支店へ売上・本店より仕入・外部への売上',
        ],
        correctChoiceIndex: 0,
        explanation: '照合勘定である「本店」「支店」と、内部商品移動である「支店へ売上」「本店より仕入」は、合併時に全額相殺されて合併財務諸表には一切表示されません。',
      },
    ],
  },

  // =========================================================================
  // N27: 連結会計① 支配獲得日と連結1年目
  // =========================================================================
  {
    id: 'N27',
    zoneId: 'zone5',
    stepPhase: 5,
    goldenOrder: GOLDEN_PATH_ORDER.indexOf('N27') + 1,
    level: '2級商業',
    primaryElement: 'equity',
    position: NODE_COORDINATES['N27'],
    landmarkIcon: '🤝',
    title: '連結会計① 支配獲得日と1年目',
    catchphrase: '親の「子会社株式」と子の「純資産」がガッチャンコ消滅！差額が「のれん」と「非支配株主持分」になる',
    importance: 'S',
    estimatedMinutes: 45,
    examRevision2027: {
      status: 'unchanged',
      badgeText: '2027改定 変更なし（第3問の王道）',
      detailNote:
        '日商簿記2級 第3問の最頻出論点。支配獲得日の相殺消去、のれん償却、1年目利益按分と配当修正を確実にマスターしましょう。',
    },
    relatedEdges: [
      { targetId: 'N10', label: '個別B/Sの子会社株式がここで消去される', kind: 'prerequisite' },
      { targetId: 'N20', label: '子の純資産（資本金・剰余金）を消去', kind: 'prerequisite' },
      { targetId: 'N26', label: '同じ会社の本支店→別会社の親子連結へ', kind: 'flow' },
      { targetId: 'N28', label: '2年目以降は「開始仕訳」へタイムシフト', kind: 'flow' },
    ],
    storyIntro: [
      {
        speaker: 'アオハル社長',
        avatar: '🧑‍💼',
        text: 'ついにライバル店「ビギナーズ社（S社）」の株式80%を45万円で買い取ったぞ！これでアオハルHDが親会社、ビギナーズ社が子会社だ！',
        highlightWord: '親会社・子会社',
      },
      {
        speaker: 'マキ先輩',
        avatar: '👩‍🏫',
        text: 'おめでとう！でも「親会社の子会社株式（資産）」と「子会社の資本金や剰余金（純資産）」をそのまま足すと、同じグループのお金を二重にカウントしちゃうの。',
        highlightWord: '二重にカウント',
      },
      {
        speaker: 'アオハル社長',
        avatar: '🧑‍💼',
        text: 'なるほど！合体するときは「親の投資（子会社株式）」と「子の資本」を相殺して消すんだな！あれ、S社の純資産は50万円あるから、80%分は40万円のはず…5万円高く買った差額は何になるんだ？',
      },
      {
        speaker: 'マキ先輩',
        avatar: '👩‍🏫',
        text: 'その5万円こそがS社のブランド力＝「のれん（無形固定資産）」！そして親が買わなかった残り20%（10万円）は外部株主のものだから「非支配株主持分」に振り替えるのよ！',
        highlightWord: 'のれん・非支配株主持分',
      },
    ],
    ponchie: {
      kind: 'hierarchy-block',
      title: '支配獲得日の「投資と資本の相殺消去」合体ブロック図',
      subtitle: 'P社の投資 ¥450,000 と S社純資産 ¥500,000（親80%＝¥400,000）の対決！',
      blocks: [
        {
          id: 'p-inv',
          column: 'parent',
          label: 'P社：子会社株式',
          subLabel: '取得価額 ¥450,000 (80%取得)',
          element: 'asset',
          heightUnits: 5,
          badge: '投資',
        },
        {
          id: 's-eq',
          column: 'subsidiary',
          label: 'S社：純資産合計',
          subLabel: '資本金30万＋資本準備金8万＋繰越12万＝50万',
          element: 'equity',
          heightUnits: 5,
          badge: '資本',
        },
        {
          id: 'elim',
          column: 'eliminated',
          label: '相殺消去（80%部分）',
          subLabel: '子会社株式45万 vs S社純資産×80%＝40万',
          element: 'equity',
          heightUnits: 4,
          badge: 'グループ内消去',
        },
        {
          id: 'cons-gw',
          column: 'consolidated',
          label: 'のれん（無形固定資産）',
          subLabel: '450,000 − 400,000 ＝ ¥50,000',
          element: 'asset',
          heightUnits: 2,
          badge: '超過収益力',
        },
        {
          id: 'cons-nci',
          column: 'consolidated',
          label: '非支配株主持分（純資産）',
          subLabel: '500,000 × 20% ＝ ¥100,000',
          element: 'equity',
          heightUnits: 2,
          badge: '外部株主20%',
        },
      ],
      links: [
        { fromId: 'p-inv', toId: 'elim', label: '投資全額を消去' },
        { fromId: 's-eq', toId: 'elim', label: '親80%分を相殺' },
        { fromId: 'elim', toId: 'cons-gw', label: '高く買った差額' },
        { fromId: 's-eq', toId: 'cons-nci', label: '残り20%を振替' },
      ],
      takeaway: '「(借) 子の純資産全額 ＋ のれん ／ (貸) 子会社株式 ＋ 非支配株主持分」が連結のスタートライン！',
    },
    coreSummaryPoints: [
      '支配獲得日の仕訳：S社の「資本金・資本準備金・繰越利益剰余金」を全額借方で消し、P社の「子会社株式」を貸方で消す。',
      'のれんの計算：取得価額 − (支配獲得時のS社純資産 × 親会社持分比率)。プラスなら「のれん（資産）」、マイナス（割安買収）なら「負ののれん発生益（特別利益）」。',
      'のれん償却：発生年度から20年以内の定額法で償却（例：10年なら毎年「のれん償却 / のれん」）。',
      '1年目のS社当期純利益の按分：S社利益のうち非支配株主の取り分を「(借) 非支配株主に帰属する当期純利益 / (貸) 非支配株主持分」で振り替える。',
      '1年目のS社配当金の修正：S社が支払った配当（借方 繰越利益剰余金）を貸方で取り消し、親受取分は「受取配当金」、外部受取分は「非支配株主持分」の減少で消す！',
    ],
    interactiveLab: {
      type: 'consolidation',
      title: 'アオハルHD × ビギナーズ社：支配獲得日〜連結1年目ラボ',
      parentName: 'アオハルHD（P社）',
      subName: 'ビギナーズ社（S社）',
      ownershipPct: 80,
      acquisitionYear: '×1年3月31日（支配獲得日）',
      subEquityAtAcq: {
        capital: 300000,
        capitalSurplus: 80000,
        retainedEarnings: 120000,
      },
      investmentCost: 450000,
      goodwillYears: 10,
      years: [
        {
          yearLabel: '×1年3月31日（支配獲得日）',
          subNetIncome: 0,
          subDividend: 0,
          journalEntries: [
            {
              label: '投資と資本の相殺消去（のれん ¥50,000・非支配株主持分 ¥100,000）',
              isEditable: true,
              debits: [
                { account: '資本金', amount: 300000 },
                { account: '資本準備金', amount: 80000 },
                { account: '繰越利益剰余金', amount: 120000 },
                { account: 'のれん', amount: 50000 },
              ],
              credits: [
                { account: '子会社株式', amount: 450000 },
                { account: '非支配株主持分', amount: 100000 },
              ],
            },
          ],
        },
        {
          yearLabel: '×2年3月31日（連結1年目）',
          subNetIncome: 60000,
          subDividend: 20000,
          journalEntries: [
            {
              label: '① 投資と資本の相殺消去（支配獲得日と同一）',
              isEditable: false,
              debits: [
                { account: '資本金', amount: 300000 },
                { account: '資本準備金', amount: 80000 },
                { account: '繰越利益剰余金', amount: 120000 },
                { account: 'のれん', amount: 50000 },
              ],
              credits: [
                { account: '子会社株式', amount: 450000 },
                { account: '非支配株主持分', amount: 100000 },
              ],
            },
            {
              label: '② のれんの償却（10年定額法：50,000 ÷ 10年）',
              isEditable: true,
              debits: [{ account: 'のれん償却', amount: 5000 }],
              credits: [{ account: 'のれん', amount: 5000 }],
            },
            {
              label: '③ S社当期純利益 ¥60,000 の非支配株主20%分を按分',
              isEditable: true,
              debits: [{ account: '非支配株主に帰属する当期純利益', amount: 12000 }],
              credits: [{ account: '非支配株主持分', amount: 12000 }],
            },
            {
              label: '④ S社配当金 ¥20,000 の修正（P社80%=16,000, 外部20%=4,000）',
              isEditable: true,
              debits: [
                { account: '受取配当金', amount: 16000 },
                { account: '非支配株主持分', amount: 4000 },
              ],
              credits: [{ account: '繰越利益剰余金', amount: 20000 }],
            },
          ],
        },
      ],
    },
    miniDrills: [
      {
        id: 'n27-d1',
        prompt: 'P社は×1年3月31日に、S社（資本金200,000円、資本準備金50,000円、繰越利益剰余金150,000円）の発行済株式の75%を330,000円で取得して支配を獲得した。支配獲得日の投資と資本の相殺消去仕訳を入力せよ。',
        kind: 'journal',
        journalAnswer: {
          debits: [
            { account: '資本金', amount: 200000 },
            { account: '資本準備金', amount: 50000 },
            { account: '繰越利益剰余金', amount: 150000 },
            { account: 'のれん', amount: 30000 },
          ],
          credits: [
            { account: '子会社株式', amount: 330000 },
            { account: '非支配株主持分', amount: 100000 },
          ],
        },
        explanation: 'S社純資産合計400,000円のうちP社持分75%＝300,000円。取得価額330,000円との差額30,000円が「のれん」。残り25%＝100,000円が「非支配株主持分」です。',
      },
      {
        id: 'n27-d2',
        prompt: '上記のS社が連結1年目に当期純利益 80,000円を計上し、期末に配当金 30,000円（P社75%、非支配株主25%）を行った。このうち「配当金の修正仕訳」を入力せよ。',
        kind: 'journal',
        journalAnswer: {
          debits: [
            { account: '受取配当金', amount: 22500 },
            { account: '非支配株主持分', amount: 7500 },
          ],
          credits: [{ account: '繰越利益剰余金', amount: 30000 }],
        },
        explanation: 'S社が支払った配当30,000円は連結上「グループ外への資金流出（25%＝7,500円）」と「内部での資金移動（75%＝22,500円）」に分け、S社の繰越利益剰余金減少を取り消します。',
      },
      {
        id: 'n27-d3',
        prompt: 'P社はS社（純資産合計 600,000円）の株式70%を460,000円で取得した。このとき発生する「のれん」はいくらか？',
        kind: 'numeric',
        numericAnswer: 40000,
        unit: '円',
        explanation: 'S社純資産600,000円 × 70% ＝ 420,000円。これより 460,000 − 420,000 ＝ 40,000円 高く買っているため、のれんは40,000円となります。',
      },
      {
        id: 'n27-d4',
        prompt: '株式の取得価額が「取得した子会社純資産の持分額」を下回った場合（いわゆる割安買収）に生じる「負ののれん」は、連結財務諸表上どのように処理するか？',
        kind: 'choice',
        choices: [
          '発生した期の「負ののれん発生益（特別利益）」として一括計上する',
          '負債に計上して20年以内の定額法で取り崩す',
          '資本準備金に直接加算して償却しない',
          '子会社株式の帳簿価額を増額修正する',
        ],
        correctChoiceIndex: 0,
        explanation: '正ののれんは資産計上して20年以内で償却しますが、負ののれんは資産性を認めず、発生年度に一括で「負ののれん発生益（特別利益）」として処理します。',
      },
    ],
  },

  // =========================================================================
  // N28: 連結会計② 連結2年目以降と「開始仕訳」の本質
  // =========================================================================
  {
    id: 'N28',
    zoneId: 'zone5',
    stepPhase: 5,
    goldenOrder: GOLDEN_PATH_ORDER.indexOf('N28') + 1,
    level: '2級商業',
    primaryElement: 'equity',
    position: NODE_COORDINATES['N28'],
    landmarkIcon: '⏳',
    title: '連結会計② 開始仕訳のタイムマシン',
    catchphrase: '連結帳簿は存在しない！毎年「個別B/Sの単純合算」からやり直すため、昨年の修正を期首残高で再現する',
    importance: 'S',
    estimatedMinutes: 40,
    examRevision2027: {
      status: 'unchanged',
      badgeText: '2027改定 変更なし（差がつく核心）',
      detailNote:
        '連結2年目以降の精算表は「なぜ開始仕訳が必要か」と「P/L科目が繰越利益剰余金に変わるルール」さえ掴めば一気に得点源になります。',
    },
    relatedEdges: [
      { targetId: 'N27', label: '1年目の仕訳を期首残高へタイムシフト', kind: 'prerequisite' },
      { targetId: 'N29', label: '成果連結・未実現利益も2年目開始仕訳に合流', kind: 'flow' },
    ],
    storyIntro: [
      {
        speaker: 'アオハル社長',
        avatar: '🧑‍💼',
        text: '連結1年目のB/S・P/Lが完成したぞ！さて2年目だけど、去年の連結B/Sの残高をそのまま引き継いで仕訳すれば楽チンだよな？',
      },
      {
        speaker: 'マキ先輩',
        avatar: '👩‍🏫',
        text: 'ブブーッ！実は世の中に「連結専用の総勘定元帳」は存在しないの！毎年決算のたびに、P社とS社の個別財務諸表を「単純合算」するところからゼロスタートするのよ！',
        highlightWord: '毎年ゼロスタート',
      },
      {
        speaker: 'アオハル社長',
        avatar: '🧑‍💼',
        text: 'えっ！？じゃあ去年の「のれん償却」や「非支配株主への利益配分」も消えちゃってるってこと！？',
      },
      {
        speaker: 'マキ先輩',
        avatar: '👩‍🏫',
        text: 'そう！だから2年目のスタート時に、昨年までの連結修正をタイムマシンで期首へ再現する「開始仕訳」を切るの。そのとき、去年の費用・収益はすべて「繰越利益剰余金（期首残高）」に姿を変えるのよ！',
        highlightWord: '開始仕訳',
      },
    ],
    ponchie: {
      kind: 'timeline-cut',
      title: '連結タイムマシン「開始仕訳」変換メカニズム',
      subtitle: '前期のP/L科目（収益・費用）は、翌期首に「繰越利益剰余金」へバトンタッチ！',
      points: [
        {
          id: 'acq',
          dateLabel: '×1年3月31日',
          eventTitle: '支配獲得日',
          detail: 'S社純資産500,000（80%取得・450,000）を相殺し、のれん50,000・非支配株主持分100,000を認識',
          journalPreview: '(借)資本等500,000 のれん50,000 / (貸)子会社株式450,000 非支100,000',
        },
        {
          id: 'y1',
          dateLabel: '×2年3月31日',
          eventTitle: '連結1年目の修正',
          detail: '当期分の「のれん償却 5,000」「非支配株主利益 12,000」「受取配当金 16,000」などのP/L科目を使って修正',
          journalPreview: 'のれん償却5,000 / 非支配株主に帰属する当期純利益12,000 / 受取配当金16,000',
        },
        {
          id: 'y2-start',
          dateLabel: '×2年4月1日',
          eventTitle: '2年目 開始仕訳（タイムマシン！）',
          detail: '1年目のP/L科目は翌期首の「繰越利益剰余金」に置き換えて再現！B/S科目はそのまま引き継ぐ',
          highlight: true,
          journalPreview: '(借)繰越利益剰余金5,000 / (貸)のれん5,000｜(借)繰越利益剰余金8,000 / (貸)非支8,000',
        },
        {
          id: 'y2-end',
          dateLabel: '×3年3月31日',
          eventTitle: '連結2年目の当期修正',
          detail: '開始仕訳で期首状態を揃えたあと、2年目当期分ののれん償却5,000・S社利益按分・配当修正を追加！',
          journalPreview: 'のれん償却 5,000 / のれん 5,000 等（当期のP/L科目を使用）',
        },
      ],
      spans: [
        {
          fromId: 'acq',
          toId: 'y2-start',
          label: '前期までの全修正を期首時点へ圧縮（B/S科目そのまま・P/L科目→繰越利益剰余金）',
          element: 'equity',
        },
        {
          fromId: 'y2-start',
          toId: 'y2-end',
          label: '当期の取引・償却・利益按分を上乗せして連結2年目完成',
          element: 'revenue',
        },
      ],
      takeaway: '開始仕訳＝「前期までの連結仕訳のP/L科目をすべて繰越利益剰余金に書き換えて合算したもの」！',
    },
    coreSummaryPoints: [
      'なぜ開始仕訳が必要か：連結決算書は「毎年、親子の個別試算表を合算し直して作る」ため、前期末の連結修正が個別帳簿に残っていないから。',
      '開始仕訳の変換法則：前期以前の連結修正仕訳のうち、収益・費用（P/L科目）はすべて「繰越利益剰余金（期首残高）」に置換する。資産・負債・純資産（B/S科目）はそのまま！',
      '前期のれん償却の開始仕訳：(借) 繰越利益剰余金 / (貸) のれん（前期までの累計償却額）。',
      '前期利益按分＆配当の開始仕訳：1年目の「利益按分12,000 − 配当非支配分4,000 ＝ 8,000」は、タイムテーブル上「(S社前期利益 − S社前期配当) × 非支配20%」と完全一致し、(借) 繰越利益剰余金 8,000 / (貸) 非支配株主持分 8,000 にまとまる！',
      'タイムテーブル検算術：連結N年目の期末「非支配株主持分」は、常に「その期末時点のS社純資産合計 × 非支配株主比率」に一致する（内部未実現利益のアップストリームがない場合）。',
    ],
    interactiveLab: {
      type: 'consolidation',
      title: 'アオハルHD × ビギナーズ社：支配獲得日 → 1年目 → 2年目タイムテーブル連動ラボ',
      parentName: 'アオハルHD（P社）',
      subName: 'ビギナーズ社（S社）',
      ownershipPct: 80,
      acquisitionYear: '×1年3月31日',
      subEquityAtAcq: {
        capital: 300000,
        capitalSurplus: 80000,
        retainedEarnings: 120000,
      },
      investmentCost: 450000,
      goodwillYears: 10,
      years: [
        {
          yearLabel: '×1年3月31日（支配獲得日）',
          subNetIncome: 0,
          subDividend: 0,
          journalEntries: [
            {
              label: '投資と資本の相殺消去',
              isEditable: false,
              debits: [
                { account: '資本金', amount: 300000 },
                { account: '資本準備金', amount: 80000 },
                { account: '繰越利益剰余金', amount: 120000 },
                { account: 'のれん', amount: 50000 },
              ],
              credits: [
                { account: '子会社株式', amount: 450000 },
                { account: '非支配株主持分', amount: 100000 },
              ],
            },
          ],
        },
        {
          yearLabel: '×2年3月31日（連結1年目）',
          subNetIncome: 60000,
          subDividend: 20000,
          journalEntries: [
            {
              label: '1年目 投資資本消去・償却・利益按分・配当修正（累計）',
              isEditable: false,
              debits: [
                { account: 'のれん償却', amount: 5000 },
                { account: '非支配株主に帰属する当期純利益', amount: 12000 },
                { account: '受取配当金', amount: 16000 },
                { account: '非支配株主持分', amount: 4000 },
              ],
              credits: [
                { account: 'のれん', amount: 5000 },
                { account: '非支配株主持分', amount: 12000 },
                { account: '繰越利益剰余金', amount: 20000 },
              ],
            },
          ],
        },
        {
          yearLabel: '×3年3月31日（連結2年目：開始仕訳＋当期修正）',
          subNetIncome: 80000,
          subDividend: 25000,
          journalEntries: [
            {
              label: '開始仕訳① 支配獲得時の投資と資本の相殺消去',
              isEditable: false,
              debits: [
                { account: '資本金', amount: 300000 },
                { account: '資本準備金', amount: 80000 },
                { account: '繰越利益剰余金', amount: 120000 },
                { account: 'のれん', amount: 50000 },
              ],
              credits: [
                { account: '子会社株式', amount: 450000 },
                { account: '非支配株主持分', amount: 100000 },
              ],
            },
            {
              label: '開始仕訳② 前期のれん償却 ¥5,000 を期首繰越利益剰余金へ振替',
              isEditable: true,
              debits: [{ account: '繰越利益剰余金', amount: 5000 }],
              credits: [{ account: 'のれん', amount: 5000 }],
            },
            {
              label: '開始仕訳③ 前期S社増加剰余金（60,000−20,000＝40,000）の20%をNCIへ振替',
              isEditable: true,
              debits: [{ account: '繰越利益剰余金', amount: 8000 }],
              credits: [{ account: '非支配株主持分', amount: 8000 }],
            },
            {
              label: '当期① 2年目のれん償却（50,000 ÷ 10年）',
              isEditable: true,
              debits: [{ account: 'のれん償却', amount: 5000 }],
              credits: [{ account: 'のれん', amount: 5000 }],
            },
            {
              label: '当期② 2年目S社当期純利益 ¥80,000 の非支配株主20%分按分',
              isEditable: true,
              debits: [{ account: '非支配株主に帰属する当期純利益', amount: 16000 }],
              credits: [{ account: '非支配株主持分', amount: 16000 }],
            },
            {
              label: '当期③ 2年目S社配当金 ¥25,000 の修正（P80%=20,000, NCI20%=5,000）',
              isEditable: true,
              debits: [
                { account: '受取配当金', amount: 20000 },
                { account: '非支配株主持分', amount: 5000 },
              ],
              credits: [{ account: '繰越利益剰余金', amount: 25000 }],
            },
          ],
        },
      ],
    },
    miniDrills: [
      {
        id: 'n28-d1',
        prompt: '連結会計において、2年目以降も毎年「支配獲得日の投資と資本の相殺消去」を開始仕訳として行う本質的な理由はどれか？',
        kind: 'choice',
        choices: [
          '連結専用の帳簿が存在せず、毎年親会社と子会社の個別財務諸表を単純合算するところから作成し直すため',
          '会社法により子会社の資本金を毎年ゼロに戻す必要があるため',
          'のれんの償却年数を毎年見直す必要があるため',
          '非支配株主に対して毎年新しい株式を発行しているため',
        ],
        correctChoiceIndex: 0,
        explanation: '連結財務諸表は決算のたびに個別のB/S・P/Lを合算して作成するため、前期までに行った連結修正の効果を「期首残高の修正（開始仕訳）」として再現する必要があります。',
      },
      {
        id: 'n28-d2',
        prompt: '支配獲得日に計上したのれん ¥40,000（償却期間10年）について、1年目に ¥4,000 償却した。連結2年目の「開始仕訳」として行うべき仕訳を入力せよ。',
        kind: 'journal',
        journalAnswer: {
          debits: [{ account: '繰越利益剰余金', amount: 4000 }],
          credits: [{ account: 'のれん', amount: 4000 }],
        },
        explanation: '1年目の「(借) のれん償却 4,000 / (貸) のれん 4,000」のP/L科目（のれん償却）を「繰越利益剰余金（期首残高）」に置き換えるのが2年目の開始仕訳です！',
      },
      {
        id: 'n28-d3',
        prompt: 'S社（P社持分70%・非支配株主30%）の連結1年目における当期純利益が ¥50,000、配当金が ¥10,000 であった。連結2年目の開始仕訳で「非支配株主持分」へ振り替える純額仕訳を入力せよ。',
        kind: 'journal',
        journalAnswer: {
          debits: [{ account: '繰越利益剰余金', amount: 12000 }],
          credits: [{ account: '非支配株主持分', amount: 12000 }],
        },
        explanation: 'S社の1年目利益剰余金増加額は 50,000 − 10,000 ＝ 40,000円。このうち非支配株主30%分の 12,000円を(借)繰越利益剰余金/(貸)非支配株主持分 として期首振替します。',
      },
      {
        id: 'n28-d4',
        prompt: 'S社（非支配株主比率20%）の支配獲得時純資産が ¥500,000。その後、1年目（利益60,000・配当20,000）、2年目（利益80,000・配当25,000）、3年目（利益50,000・配当15,000）と推移した（未実現利益なし）。連結3年目の期末「非支配株主持分」残高はいくらか？',
        kind: 'numeric',
        numericAnswer: 126000,
        unit: '円',
        explanation: 'S社期末純資産＝ 500,000 ＋ (60,000−20,000) ＋ (80,000−25,000) ＋ (50,000−15,000) ＝ 630,000円。よって非支配株主持分＝ 630,000 × 20% ＝ 126,000円！',
      },
    ],
  },

  // =========================================================================
  // N29: 連結会計③ 成果連結・内部取引・未実現利益の消去
  // =========================================================================
  {
    id: 'N29',
    zoneId: 'zone5',
    stepPhase: 5,
    goldenOrder: GOLDEN_PATH_ORDER.indexOf('N29') + 1,
    level: '2級商業',
    primaryElement: 'revenue',
    position: NODE_COORDINATES['N29'],
    landmarkIcon: '👑',
    title: '連結会計③ 成果連結・未実現利益',
    catchphrase: 'グループ内売買は「右のポッケから左のポッケ」！アップストリームは非支配株主にも負担させろ',
    importance: 'S',
    estimatedMinutes: 50,
    examRevision2027: {
      status: 'unchanged',
      badgeText: '2027改定 変更なし（第3問ラスボス）',
      detailNote:
        'ダウンストリームとアップストリームの違い、期首・期末商品の未実現利益、土地の未実現利益消去が2級商業簿記の到達点です。',
    },
    relatedEdges: [
      { targetId: 'N28', label: '開始仕訳に期首未実現利益・貸倒調整を合流', kind: 'prerequisite' },
      { targetId: 'N09', label: 'グループ内売掛金の貸倒引当金を減額修正', kind: 'contrast' },
      { targetId: 'N26', label: '本支店の繰延内部利益と未実現利益は双子', kind: 'contrast' },
    ],
    storyIntro: [
      {
        speaker: 'アオハル社長',
        avatar: '🧑‍💼',
        text: '親会社のアオハルHDから子会社のビギナーズ社へスニーカーを30万円で売ったぞ！グループ全体の売上が30万円増えたぜ！',
      },
      {
        speaker: 'マキ先輩',
        avatar: '👩‍🏫',
        text: 'ストップ！連結グループを1つの会社と見たら、それは「右ポケットから左ポケットへ移しただけ」なの！外部のお客さんに売れていない分は売上・売上原価も未実現利益も消去よ！',
        highlightWord: '未実現利益の消去',
      },
      {
        speaker: 'アオハル社長',
        avatar: '🧑‍💼',
        text: 'なるほど！じゃあ逆に、子会社（S社）が親会社（P社）に商品を売って、P社の倉庫に売れ残っていた場合はどうなるんだ？',
      },
      {
        speaker: 'マキ先輩',
        avatar: '👩‍🏫',
        text: 'それがラスボス「アップストリーム」！S社の利益には外部株主（20%）の取り分も含まれているから、未実現利益のうち20%は「非支配株主持分」にも負担させるのが鉄則よ！',
        highlightWord: 'アップストリーム',
      },
    ],
    ponchie: {
      kind: 'actor-flow',
      title: 'ダウンストリーム vs アップストリーム 未実現利益消去フロー',
      subtitle: '「誰が利益を計上したか（売り手は誰か）」で非支配株主持分への負担が決まる！',
      actors: [
        { id: 'parent', label: 'P社（親会社 80%）', roleIcon: '🏢', sub: '利益は100%親株主のもの' },
        { id: 'sub', label: 'S社（子会社 20%外部あり）', roleIcon: '🏪', sub: '利益は親80%・非支配20%' },
        { id: 'nci', label: '非支配株主持分（20%）', roleIcon: '👥', sub: 'アップストリーム時のみ負担！' },
        { id: 'external', label: 'グループ外顧客', roleIcon: '🛍️', sub: '外へ売れたら「実現」！' },
      ],
      flows: [
        {
          from: 'parent',
          to: 'sub',
          label: '① ダウンストリーム（P→S）',
          kind: 'goods',
          element: 'revenue',
          journalHint: '売り手P社に非支配株主はいない → 期末未実現: (借) 売上原価 / (貸) 商品（全額親負担）',
        },
        {
          from: 'sub',
          to: 'parent',
          label: '② アップストリーム（S→P）',
          kind: 'goods',
          element: 'expense',
          journalHint: '売り手S社の利益を取り消す → まず (借) 売上原価 / (貸) 商品 で全額消去！',
        },
        {
          from: 'sub',
          to: 'nci',
          label: '③ アップストリーム時のみNCI負担（20%）',
          kind: 'journal',
          element: 'equity',
          journalHint: '期末未実現×20%: (借) 非支配株主持分 / (貸) 非支配株主に帰属する当期純利益',
        },
        {
          from: 'parent',
          to: 'external',
          label: '④ 期首商品が当期外販されたら実現（戻入）',
          kind: 'money',
          element: 'asset',
          journalHint: '期首未実現: (借) 繰越利益剰余金 / (貸) 売上原価（アップならNCI20%も逆調整）',
        },
      ],
      takeaway: '「ダウン＝親のみ負担」「アップ＝非支配株主にも持分比率分を負担させる」！債権債務・売上相殺は比率関係なく全額消去。',
    },
    coreSummaryPoints: [
      '内部取引・債権債務の全額相殺：グループ間の「売上 / 売上原価」「買掛金 / 売掛金」「借入金 / 貸付金」「受取利息 / 支払利息」は持分比率に関係なく100%消去する。',
      '貸倒引当金の調整：グループ内売掛金に設定した引当金は不要になるため「(借) 貸倒引当金 / (貸) 貸倒引当金繰入」で減額（2年目期首分は「繰越利益剰余金」）。',
      '期末商品未実現利益（ダウン P→S）：「(借) 売上原価 / (貸) 商品」のみ。NCI負担なし。',
      '期末商品未実現利益（アップ S→P）：「(借) 売上原価 / (貸) 商品」に加え、「(借) 非支配株主持分 / (貸) 非支配株主に帰属する当期純利益」で非支配株主比率分を負担させる！',
      '期首商品未実現利益（当期実現）：開始仕訳＋実現をまとめた「(借) 繰越利益剰余金 / (貸) 売上原価」（アップはさらに「(借) 非支配株主に帰属する当期純利益 / (貸) 非支配株主持分」＋開始仕訳でNCI逆調整）。',
      '土地の未実現利益：売却年度は「(借) 固定資産売却益 / (貸) 土地」。グループ外へ売るまで毎年開始仕訳「(借) 繰越利益剰余金 / (貸) 土地」を続ける（アップならNCI負担も）。',
    ],
    interactiveLab: {
      type: 'consolidation',
      title: 'アオハルHD × ビギナーズ社：成果連結・ダウン＆アップストリーム統合ラボ',
      parentName: 'アオハルHD（P社）',
      subName: 'ビギナーズ社（S社）',
      ownershipPct: 80,
      acquisitionYear: '×1年3月31日',
      subEquityAtAcq: {
        capital: 300000,
        capitalSurplus: 80000,
        retainedEarnings: 120000,
      },
      investmentCost: 450000,
      goodwillYears: 10,
      years: [
        {
          yearLabel: '×2年3月31日（1年目：ダウンストリーム P→S）',
          subNetIncome: 50000,
          subDividend: 10000,
          internalSales: 200000,
          unrealizedProfitEnding: 12000,
          journalEntries: [
            {
              label: '① P→S 内部売上 ¥200,000 の相殺消去',
              isEditable: false,
              debits: [{ account: '売上', amount: 200000 }],
              credits: [{ account: '売上原価', amount: 200000 }],
            },
            {
              label: '② P社売掛金 ¥40,000・S社買掛金 ¥40,000 の相殺',
              isEditable: false,
              debits: [{ account: '買掛金', amount: 40000 }],
              credits: [{ account: '売掛金', amount: 40000 }],
            },
            {
              label: '③ 内部売掛金 ¥40,000 への貸倒引当金（2%=¥800）の修正',
              isEditable: false,
              debits: [{ account: '貸倒引当金', amount: 800 }],
              credits: [{ account: '貸倒引当金繰入', amount: 800 }],
            },
            {
              label: '④ 期末商品（P→S）¥60,000（利益率20%）の未実現利益消去',
              isEditable: true,
              debits: [{ account: '売上原価', amount: 12000 }],
              credits: [{ account: '商品', amount: 12000 }],
            },
          ],
        },
        {
          yearLabel: '×3年3月31日（2年目：期首戻入＋アップストリーム S→P＋土地）',
          subNetIncome: 70000,
          subDividend: 20000,
          internalSales: 300000,
          unrealizedProfitEnding: 15000,
          journalEntries: [
            {
              label: '① 期首商品（P→S）未実現利益 ¥12,000 の戻入（開始仕訳＋当期実現）',
              isEditable: true,
              debits: [{ account: '繰越利益剰余金', amount: 12000 }],
              credits: [{ account: '売上原価', amount: 12000 }],
            },
            {
              label: '② S→P 内部売上 ¥300,000 ＆ 期末債権債務 ¥50,000 の相殺',
              isEditable: false,
              debits: [
                { account: '売上', amount: 300000 },
                { account: '買掛金', amount: 50000 },
              ],
              credits: [
                { account: '売上原価', amount: 300000 },
                { account: '売掛金', amount: 50000 },
              ],
            },
            {
              label: '③ 貸倒引当金の調整（前期 ¥800 の開始仕訳＋当期増加 ¥200）',
              isEditable: false,
              debits: [{ account: '貸倒引当金', amount: 1000 }],
              credits: [
                { account: '繰越利益剰余金', amount: 800 },
                { account: '貸倒引当金繰入', amount: 200 },
              ],
            },
            {
              label: '④ 当期末商品（S→P アップストリーム）未実現利益 ¥15,000 の消去',
              isEditable: true,
              debits: [{ account: '売上原価', amount: 15000 }],
              credits: [{ account: '商品', amount: 15000 }],
            },
            {
              label: '⑤ アップストリーム未実現利益の非支配株主負担（15,000 × 20% = 3,000）',
              isEditable: true,
              debits: [{ account: '非支配株主持分', amount: 3000 }],
              credits: [{ account: '非支配株主に帰属する当期純利益', amount: 3000 }],
            },
            {
              label: '⑥ 土地の未実現利益消去（P→Sへ簿価 ¥80,000 の土地を ¥100,000 で売却）',
              isEditable: true,
              debits: [{ account: '固定資産売却益', amount: 20000 }],
              credits: [{ account: '土地', amount: 20000 }],
            },
          ],
        },
      ],
    },
    miniDrills: [
      {
        id: 'n29-d1',
        prompt: '当期中、P社はS社（持分80%）へ商品 ¥150,000 を掛けで販売し、期末時点で ¥30,000 が未回収である。連結修正仕訳のうち、内部取引と債権債務の相殺消去を入力せよ。',
        kind: 'journal',
        journalAnswer: {
          debits: [
            { account: '売上', amount: 150000 },
            { account: '買掛金', amount: 30000 },
          ],
          credits: [
            { account: '売上原価', amount: 150000 },
            { account: '売掛金', amount: 30000 },
          ],
        },
        explanation: '内部取引・債権債務の相殺には持分比率（80%）を掛けません！グループ内部の売上150,000と売掛・買掛30,000を全額相殺します。',
      },
      {
        id: 'n29-d2',
        prompt: '前期末に内部売掛金 ¥30,000（貸倒引当金設定率2%＝¥600）、当期末に内部売掛金 ¥50,000（同2%＝¥1,000）がある。連結2年目の「開始仕訳（¥600）」とは別に、当期増減分の貸倒引当金調整仕訳を入力せよ。',
        kind: 'journal',
        journalAnswer: {
          debits: [{ account: '貸倒引当金', amount: 400 }],
          credits: [{ account: '貸倒引当金繰入', amount: 400 }],
        },
        explanation: '前期末分600円は開始仕訳(借)貸倒引当金600/(貸)繰越利益剰余金600で処理済み。当期末は合計1,000円消したいため、増加分の 1,000 − 600 ＝ 400円を当期の繰入から減額します。',
      },
      {
        id: 'n29-d3',
        prompt: 'アップストリーム（S社→P社、非支配株主比率20%）によりS社がP社に販売した商品が期末に残り、未実現利益 ¥20,000 が含まれている。「売上原価 / 商品 20,000」に加えて行う「非支配株主持分への負担仕訳」を入力せよ。',
        kind: 'journal',
        journalAnswer: {
          debits: [{ account: '非支配株主持分', amount: 4000 }],
          credits: [{ account: '非支配株主に帰属する当期純利益', amount: 4000 }],
        },
        explanation: '売り手であるS社の利益20,000円を取り消すため、その20%（4,000円）だけ「非支配株主持分」と「非支配株主に帰属する当期純利益（P/L控除額）」を減額します！',
      },
      {
        id: 'n29-d4',
        prompt: 'P社が保有していた土地（帳簿価額 ¥500,000）を、当期中にS社へ ¥620,000 で売却し、S社は期末時点でも保有している。当期の土地に関する連結修正仕訳を入力せよ。',
        kind: 'journal',
        journalAnswer: {
          debits: [{ account: '固定資産売却益', amount: 120000 }],
          credits: [{ account: '土地', amount: 120000 }],
        },
        explanation: 'グループ内で土地を動かしただけなので、P社が計上した「固定資産売却益 120,000円」と、S社の土地が増えた分 120,000円を相殺消去します。',
      },
      {
        id: 'n29-d5',
        prompt: 'S社（非支配株主比率20%）の当期純利益が ¥100,000 である。S社→P社（アップストリーム）の商品取引において、期首商品の未実現利益が ¥10,000、期末商品の未実現利益が ¥15,000 あった場合、連結P/Lの「非支配株主に帰属する当期純利益」はいくらか？',
        kind: 'numeric',
        numericAnswer: 19000,
        unit: '円',
        explanation: 'S社利益 100,000 ＋ 期首実現 10,000 − 期末未実現 15,000 ＝ 95,000円（連結上のS社利益）。この20%なので 95,000 × 20% ＝ 19,000円となります！',
      },
    ],
  },
];
