import type { CbtExamSpec } from '../../types/accounting';

export const EXAM_3KYU: CbtExamSpec = {
  id: 'exam-3kyu-full',
  level: '3級',
  title: '日商簿記3級 卒業CBT模擬試験',
  subtitle: '60分・100点満点（合格基準70点）｜2027年4月改定（売上原価対立法・電債等）対応注記付き',
  durationMinutes: 60,
  passingScore: 70,
  totalScore: 100,
  examMode: 'both',
  sections: [
    {
      id: 'sec-3kyu-1',
      title: '第1問 仕訳問題（45点）',
      description: '以下の各取引について仕訳を行いなさい（3点×15問＝45点）。勘定科目は選択肢から選ぶこと。',
      maxPoints: 45,
      questions: [
        {
          id: 'q-3-1-1',
          nodeId: 'N03',
          kind: 'journal',
          points: 3,
          prompt:
            '小口現金（定額資金前渡法）について、用度係から旅費交通費8,400円および通信費3,600円の支払報告を受け、直ちに普通預金から同額を小口現金へ補給した。',
          journalAnswer: {
            debits: [
              { account: '旅費交通費', amount: 8400 },
              { account: '通信費', amount: 3600 },
            ],
            credits: [{ account: '普通預金', amount: 12000 }],
          },
          explanation:
            '定額資金前渡法（インプレスト・システム）では、報告と同時に補給を行うため、報告時の費用発生（借方：旅費交通費・通信費）と補給時の支出（貸方：普通預金）をまとめて仕訳します（小口現金勘定の残高は常に一定）。',
        },
        {
          id: 'q-3-1-2',
          nodeId: 'N06',
          kind: 'journal',
          points: 3,
          prompt:
            '商品200,000円をクレジット払いの条件で販売し、信販会社への手数料（販売代金の3%）を差し引いた残額をクレジット売掛金とした。',
          journalAnswer: {
            debits: [
              { account: 'クレジット売掛金', amount: 194000 },
              { account: '支払手数料', amount: 6000 },
            ],
            credits: [{ account: '売上', amount: 200000 }],
          },
          explanation:
            'クレジット販売では、信販会社への手数料（200,000×3%＝6,000円）を販売時に「支払手数料」として計上し、差し引き194,000円を「クレジット売掛金」とします。',
        },
        {
          id: 'q-3-1-3',
          nodeId: 'N06',
          kind: 'journal',
          points: 3,
          examMode: 'both',
          prompt:
            '【売上原価対立法（※2027年4月〜3級範囲）】原価120,000円の商品（商品勘定に記帳済み）を180,000円で掛け販売した。売上計上と同時に売上原価への振替仕訳を行いないさい。',
          journalAnswer: {
            debits: [
              { account: '売掛金', amount: 180000 },
              { account: '売上原価', amount: 120000 },
            ],
            credits: [
              { account: '売上', amount: 180000 },
              { account: '商品', amount: 120000 },
            ],
          },
          explanation:
            '売上原価対立法では、販売のつど「(借)売掛金/(貸)売上」と同時に「(借)売上原価/(貸)商品」の仕訳を行い、常に売上原価と期末商品残高を帳簿上で把握します（2027年4月以降の日商簿記3級でも重要論点）。',
        },
        {
          id: 'q-3-1-4',
          nodeId: 'N05',
          kind: 'journal',
          points: 3,
          prompt:
            '商品300,000円を仕入れ、代金は掛けとした。なお、当社負担の引取運賃15,000円は現金で支払った（三分法）。',
          journalAnswer: {
            debits: [{ account: '仕入', amount: 315000 }],
            credits: [
              { account: '買掛金', amount: 300000 },
              { account: '現金', amount: 15000 },
            ],
          },
          explanation:
            '仕入諸掛（引取運賃など当社負担の付随費用）は「仕入」の取得原価に含めます（300,000＋15,000＝315,000円）。',
        },
        {
          id: 'q-3-1-5',
          nodeId: 'N08',
          kind: 'journal',
          points: 3,
          prompt:
            '得意先に対する売掛金250,000円の決済として、取引銀行より電子記録債権が発生した旨の通知を受けた。',
          journalAnswer: {
            debits: [{ account: '電子記録債権', amount: 250000 }],
            credits: [{ account: '売掛金', amount: 250000 }],
          },
          explanation:
            '電子記録債権（でんさい）の発生により、資産「電子記録債権」が増加し、「売掛金」が減少します。2027年4月以降の紙の手形廃止後はさらに重要度が高まります。',
        },
        {
          id: 'q-3-1-6',
          nodeId: 'N08',
          kind: 'journal',
          points: 3,
          examMode: 'until-2027-03',
          prompt:
            '【〜2027年3月受験対応】仕入先から商品150,000円を仕入れ、代金は当店振出しの約束手形で支払った（※2027年4月以降は電子記録債務へ移行）。',
          journalAnswer: {
            debits: [{ account: '仕入', amount: 150000 }],
            credits: [{ account: '支払手形', amount: 150000 }],
          },
          explanation:
            '約束手形を振り出して仕入れた場合は負債「支払手形」が増加します（2027年4月以降の試験では約束手形・為替手形が除外され、電子記録債務が中心となります）。',
        },
        {
          id: 'q-3-1-7',
          nodeId: 'N15',
          kind: 'journal',
          points: 3,
          prompt:
            '従業員の給料420,000円について、源泉所得税24,000円および社会保険料58,000円を差し引き、残額を普通預金から振り込んだ。なお、各預り金は科目を分けて処理する。',
          journalAnswer: {
            debits: [{ account: '給料', amount: 420000 }],
            credits: [
              { account: '所得税預り金', amount: 24000 },
              { account: '社会保険料預り金', amount: 58000 },
              { account: '普通預金', amount: 338000 },
            ],
          },
          explanation:
            '給料総額420,000円を費用計上し、差し引いた所得税・社会保険料はそれぞれ「所得税預り金」「社会保険料預り金」（負債）として処理し、手取額338,000円を普通預金から支払います。',
        },
        {
          id: 'q-3-1-8',
          nodeId: 'N15',
          kind: 'journal',
          points: 3,
          prompt:
            '従業員が出張から戻り、出張前に概算払いしていた仮払金50,000円について、旅費交通費43,000円の領収書と残額7,000円の現金返還を受けて精算した。',
          journalAnswer: {
            debits: [
              { account: '旅費交通費', amount: 43000 },
              { account: '現金', amount: 7000 },
            ],
            credits: [{ account: '仮払金', amount: 50000 }],
          },
          explanation:
            '内容・金額が確定したら「仮払金」（資産）を貸方で取り崩し、確定した費用「旅費交通費」と返還された「現金」を借方に記入します。',
        },
        {
          id: 'q-3-1-9',
          nodeId: 'N15',
          kind: 'journal',
          points: 3,
          prompt:
            '取引銀行から600,000円（期間3ヶ月、年利4%）を借り入れ、利息を差し引かれた残額が当座預金に振り込まれた。借入金は「借入金」勘定で処理する。',
          journalAnswer: {
            debits: [
              { account: '当座預金', amount: 594000 },
              { account: '支払利息', amount: 6000 },
            ],
            credits: [{ account: '借入金', amount: 600000 }],
          },
          explanation:
            '利息＝600,000円×4%×3ヶ月÷12ヶ月＝6,000円。借入時に差し引かれるため「支払利息」6,000円を借方に計上し、手取額594,000円を当座預金の増加とします。',
        },
        {
          id: 'q-3-1-10',
          nodeId: 'N11',
          kind: 'journal',
          points: 3,
          prompt:
            '期首において、取得原価800,000円・減価償却累計額520,000円（記帳方法は間接法）の備品を310,000円で売却し、代金は翌月末に受け取ることとした。',
          journalAnswer: {
            debits: [
              { account: '備品減価償却累計額', amount: 520000 },
              { account: '未収入金', amount: 310000 },
            ],
            credits: [
              { account: '備品', amount: 800000 },
              { account: '固定資産売却益', amount: 30000 },
            ],
          },
          explanation:
            '帳簿価額＝800,000－520,000＝280,000円。売価310,000円との差額30,000円が「固定資産売却益」です。また商品以外の売却代金は「未収入金」を使います。',
        },
        {
          id: 'q-3-1-11',
          nodeId: 'N20',
          kind: 'journal',
          points: 3,
          prompt:
            '増資にあたり、1株50,000円で新株式20株を発行し、全額の払込みを受けて当座預金とした。なお、会社法規定の最低限度額を資本金とする。',
          journalAnswer: {
            debits: [{ account: '当座預金', amount: 1000000 }],
            credits: [
              { account: '資本金', amount: 500000 },
              { account: '資本準備金', amount: 500000 },
            ],
          },
          explanation:
            '払込金額合計＝50,000円×20株＝1,000,000円。会社法では原則全額を資本金としますが、2分の1を超えない額を「資本準備金」とできるため、最低限度額＝500,000円が資本金となります。',
        },
        {
          id: 'q-3-1-12',
          nodeId: 'N20',
          kind: 'journal',
          points: 3,
          prompt:
            '株主総会において、繰越利益剰余金を財源として配当金200,000円（未払）と利益準備金20,000円の積立てが決議された。',
          journalAnswer: {
            debits: [{ account: '繰越利益剰余金', amount: 220000 }],
            credits: [
              { account: '未払配当金', amount: 200000 },
              { account: '利益準備金', amount: 20000 },
            ],
          },
          explanation:
            '剰余金の配当決議時は「繰越利益剰余金」を減らし、まだ支払っていない配当金は「未払配当金」（負債）、法定積立額は「利益準備金」（純資産）に振り替えます。',
        },
        {
          id: 'q-3-1-13',
          nodeId: 'N03',
          kind: 'journal',
          points: 3,
          prompt:
            '決算にあたり、現金過不足勘定の貸方残高14,000円のうち、8,000円は受取手数料の記帳漏れと判明したが、残額6,000円については原因が判明しなかった。',
          journalAnswer: {
            debits: [{ account: '現金過不足', amount: 14000 }],
            credits: [
              { account: '受取手数料', amount: 8000 },
              { account: '雑益', amount: 6000 },
            ],
          },
          explanation:
            '仮勘定である「現金過不足」は決算でゼロにします。貸方残高14,000円を借方で取り消し、判明分は「受取手数料」、原因不明分は「雑益」へ振り替えます。',
        },
        {
          id: 'q-3-1-14',
          nodeId: 'N18',
          kind: 'journal',
          points: 3,
          prompt:
            '当期10月1日に向こう1年分の家賃240,000円を普通預金より支払い、全額を支払家賃として処理していた。決算日（3月31日）にあたり、次期分（6ヶ月分）を繰り延べる。',
          journalAnswer: {
            debits: [{ account: '前払費用', amount: 120000 }],
            credits: [{ account: '支払家賃', amount: 120000 }],
          },
          explanation:
            '翌期分（4月〜9月の6ヶ月分：240,000×6/12＝120,000円）を当期の費用から取り消し、資産「前払費用」に繰り延べます。',
        },
        {
          id: 'q-3-1-15',
          nodeId: 'N16',
          kind: 'journal',
          points: 3,
          prompt:
            '決算にあたり、当期の法人税、住民税及び事業税が185,000円と確定した。すでに中間納付時に仮払法人税等80,000円を計上している。',
          journalAnswer: {
            debits: [{ account: '法人税、住民税及び事業税', amount: 185000 }],
            credits: [
              { account: '仮払法人税等', amount: 80000 },
              { account: '未払法人税等', amount: 105000 },
            ],
          },
          explanation:
            '年税額185,000円を「法人税、住民税及び事業税」に計上し、中間納付済みの「仮払法人税等」80,000円を取り崩し、差額105,000円を「未払法人税等」とします。',
        },
      ],
    },
    {
      id: 'sec-3kyu-2',
      title: '第2問 補助簿・商品有高帳（20点）',
      description: 'アオハル商店の4月の商品売買データと補助簿の記入ルールに関する問いに答えなさい。',
      maxPoints: 20,
      questions: [
        {
          id: 'q-3-2-1',
          nodeId: 'N21',
          kind: 'table-fill',
          points: 12,
          prompt:
            '【商品Aの4月取引データ】\n・4/1 前月繰越：10個 @ ¥1,000（¥10,000）\n・4/8 仕入：20個 @ ¥1,150（¥23,000）\n・4/15 売上：22個（売価 @ ¥2,000 ＝ ¥44,000）\n・4/22 仕入：12個 @ ¥1,200（¥14,400）\n・4/28 売上：8個（売価 @ ¥2,000 ＝ ¥16,000）\n\n先入先出法と移動平均法それぞれについて、空欄に入る金額・単価を整数で入力しなさい（各3点×4＝12点）。',
          tableColumns: ['評価方法', '項目', '回答（単位：円）'],
          tableRows: [
            {
              label: '先入先出法',
              cells: [
                { kind: 'text', value: '4/15 売上原価（払出金額）' },
                { kind: 'blank-num', id: 'c-3-2-1-a', answer: 23800, points: 3, nodeId: 'N21' },
              ],
            },
            {
              label: '先入先出法',
              cells: [
                { kind: 'text', value: '4月末 次月繰越残高（12個分）' },
                { kind: 'blank-num', id: 'c-3-2-1-b', answer: 14400, points: 3, nodeId: 'N21' },
              ],
            },
            {
              label: '移動平均法',
              cells: [
                { kind: 'text', value: '4/22 仕入直後の平均単価' },
                { kind: 'blank-num', id: 'c-3-2-1-c', answer: 1160, points: 3, nodeId: 'N21' },
              ],
            },
            {
              label: '移動平均法',
              cells: [
                { kind: 'text', value: '4月 売上原価合計（30個分）' },
                { kind: 'blank-num', id: 'c-3-2-1-d', answer: 33480, points: 3, nodeId: 'N21' },
              ],
            },
          ],
          explanation:
            '【先入先出法】4/15払出22個＝10個×1,000＋12個×1,150＝23,800円（残8個×1,150）。4/28払出8個×1,150＝9,200円。次月繰越は4/22仕入分12個×1,200＝14,400円。\n【移動平均法】4/8時点30個で33,000円→@1,100円。4/15払出22個＝24,200円（残8個8,800円）。4/22仕入後20個で23,200円→平均単価@1,160円。4/28払出8個×1,160＝9,280円。売上原価合計＝24,200＋9,280＝33,480円。',
        },
        {
          id: 'q-3-2-2',
          nodeId: 'N21',
          kind: 'table-fill',
          points: 8,
          prompt: '次の各取引について、必ず記帳する主要な補助簿（補助記入帳・補助元帳）の組合せまたは名称を選択しなさい（各2点×4＝8点）。',
          tableColumns: ['取引内容', '該当する補助簿'],
          tableRows: [
            {
              label: '取引1',
              cells: [
                { kind: 'text', value: '商品を掛けで仕入れた' },
                {
                  kind: 'blank-choice',
                  id: 'c-3-2-2-a',
                  options: [
                    '仕入帳・買掛金元帳・商品有高帳',
                    '売上帳・売掛金元帳・商品有高帳',
                    '現金出納帳・小口現金出納帳',
                    '固定資産台帳・受取手形記入帳',
                  ],
                  answerIndex: 0,
                  points: 2,
                  nodeId: 'N21',
                },
              ],
            },
            {
              label: '取引2',
              cells: [
                { kind: 'text', value: '従業員へ給料を普通預金から振り込んだ' },
                {
                  kind: 'blank-choice',
                  id: 'c-3-2-2-b',
                  options: ['当座預金出納帳', '普通預金出納帳', '売掛金元帳', '小口現金出納帳'],
                  answerIndex: 1,
                  points: 2,
                  nodeId: 'N21',
                },
              ],
            },
            {
              label: '取引3',
              cells: [
                { kind: 'text', value: '売掛金を電子記録債権の発生によって回収した' },
                {
                  kind: 'blank-choice',
                  id: 'c-3-2-2-c',
                  options: ['売掛金元帳', '買掛金元帳', '仕入帳', '固定資産台帳'],
                  answerIndex: 0,
                  points: 2,
                  nodeId: 'N21',
                },
              ],
            },
            {
              label: '取引4',
              cells: [
                { kind: 'text', value: '備品について決算で減価償却費を計上した' },
                {
                  kind: 'blank-choice',
                  id: 'c-3-2-2-d',
                  options: ['現金出納帳', '売上帳', '固定資産台帳', '支払手形記入帳'],
                  answerIndex: 2,
                  points: 2,
                  nodeId: 'N21',
                },
              ],
            },
          ],
          explanation:
            '掛け仕入は「仕入帳」「買掛金元帳」「商品有高帳」の3つに記入。普通預金の入出金は「普通預金出納帳」、売掛金の回収は「売掛金元帳」、固定資産の減価償却は「固定資産台帳」に記録します。',
        },
      ],
    },
    {
      id: 'sec-3kyu-3',
      title: '第3問 決算財務諸表作成（35点）',
      description: 'アオハル商店の決算整理前残高試算表と決算整理事項から、損益計算書・貸借対照表の空欄を完成させなさい。',
      maxPoints: 35,
      questions: [
        {
          id: 'q-3-3-1',
          nodeId: 'N25',
          kind: 'table-fill',
          points: 35,
          prompt:
            '【決算整理前残高試算表（×5年3月31日）】（単位：円）\n' +
            '■ 借方：現金 180,000 / 普通預金 920,000 / 売掛金 500,000 / 繰越商品 160,000 / 建物 2,400,000 / 備品 600,000 / 仕入 1,940,000 / 給料 680,000 / 支払家賃 260,000 / 支払利息 12,000 / 仮払法人税等 60,000（合計 7,712,000）\n' +
            '■ 貸方：買掛金 380,000 / 借入金 800,000 / 貸倒引当金 6,000 / 建物減価償却累計額 720,000 / 備品減価償却累計額 240,000 / 資本金 2,000,000 / 繰越利益剰余金 346,000 / 売上 3,200,000 / 受取手数料 20,000（合計 7,712,000）\n\n' +
            '【決算整理事項】\n' +
            '1. 期末商品棚卸高は 210,000円 である。\n' +
            '2. 売掛金の期末残高に対して 2% の貸倒引当金を差額補充法により設定する。\n' +
            '3. 建物（耐用年数30年）および備品（耐用年数5年）について、いずれも残存価額ゼロ・定額法で減価償却を行う。\n' +
            '4. 支払家賃のうち 20,000円 は次期分のため繰り延べる。\n' +
            '5. 借入金に対する当期分の未払利息 8,000円 を計上する。\n' +
            '6. 当期の法人税、住民税及び事業税が 130,000円 と確定した（仮払法人税等60,000円を充当）。',
          tableColumns: ['財務諸表区分', '表示科目（計算ポイント）', '金額（円）'],
          tableRows: [
            {
              label: 'P/L 費用',
              cells: [
                { kind: 'text', value: '売上原価（期首＋仕入－期末）' },
                { kind: 'blank-num', id: 'c-3-3-1', answer: 1890000, points: 4, nodeId: 'N23' },
              ],
            },
            {
              label: 'P/L 費用',
              cells: [
                { kind: 'text', value: '貸倒引当金繰入（差額補充）' },
                { kind: 'blank-num', id: 'c-3-3-2', answer: 4000, points: 3, nodeId: 'N22' },
              ],
            },
            {
              label: 'P/L 費用',
              cells: [
                { kind: 'text', value: '減価償却費（建物＋備品）' },
                { kind: 'blank-num', id: 'c-3-3-3', answer: 200000, points: 4, nodeId: 'N24' },
              ],
            },
            {
              label: 'P/L 費用',
              cells: [
                { kind: 'text', value: '支払家賃（繰延控除後）' },
                { kind: 'blank-num', id: 'c-3-3-4', answer: 240000, points: 3, nodeId: 'N18' },
              ],
            },
            {
              label: 'P/L 費用',
              cells: [
                { kind: 'text', value: '支払利息（未払見越加算後）' },
                { kind: 'blank-num', id: 'c-3-3-5', answer: 20000, points: 3, nodeId: 'N18' },
              ],
            },
            {
              label: 'P/L 利益',
              cells: [
                { kind: 'text', value: '当期純利益（税引後）' },
                { kind: 'blank-num', id: 'c-3-3-6', answer: 56000, points: 4, nodeId: 'N25' },
              ],
            },
            {
              label: 'B/S 資産',
              cells: [
                { kind: 'text', value: '売掛金（貸倒引当金控除後の純額）' },
                { kind: 'blank-num', id: 'c-3-3-7', answer: 490000, points: 3, nodeId: 'N22' },
              ],
            },
            {
              label: 'B/S 資産',
              cells: [
                { kind: 'text', value: '商品（期末棚卸高）' },
                { kind: 'blank-num', id: 'c-3-3-8', answer: 210000, points: 3, nodeId: 'N23' },
              ],
            },
            {
              label: 'B/S 資産',
              cells: [
                { kind: 'text', value: '建物（減価償却累計額控除後の帳簿価額）' },
                { kind: 'blank-num', id: 'c-3-3-9', answer: 1600000, points: 4, nodeId: 'N24' },
              ],
            },
            {
              label: 'B/S 純資産',
              cells: [
                { kind: 'text', value: '繰越利益剰余金（当期純利益合算後）' },
                { kind: 'blank-num', id: 'c-3-3-10', answer: 402000, points: 4, nodeId: 'N25' },
              ],
            },
          ],
          explanation:
            '1) 売上原価＝160,000＋1,940,000－210,000＝1,890,000円（B/S商品＝210,000円）。\n' +
            '2) 貸倒引当金＝500,000×2%＝10,000円→繰入額＝10,000－6,000＝4,000円（B/S売掛金純額＝490,000円）。\n' +
            '3) 減価償却費＝建物80,000＋備品120,000＝200,000円（B/S建物純額＝2,400,000－800,000＝1,600,000円）。\n' +
            '4) 支払家賃＝260,000－20,000＝240,000円、支払利息＝12,000＋8,000＝20,000円。\n' +
            '5) 当期純利益＝(売上3,200,000＋受取手数料20,000)－(1,890,000＋給料680,000＋家賃240,000＋貸引繰入4,000＋償却費200,000＋利息20,000＋法人税等130,000)＝56,000円。\n' +
            '6) B/S繰越利益剰余金＝346,000＋56,000＝402,000円（資産合計＝負債・純資産合計＝3,660,000円で貸借一致）。',
        },
      ],
    },
  ],
};
