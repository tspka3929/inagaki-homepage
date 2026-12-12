// data/build_products.py が自動作成するファイルです。直接編集せず、xlsxを更新して作り直してください。
const PRODUCT_TABS = ["野菜系", "その他①", "その他②", "肉系"];
const PRODUCTS = [
 {
  "cat": "野菜系",
  "name": "白菜キムチ（小）",
  "price": 300,
  "unit": ""
 },
 {
  "cat": "野菜系",
  "name": "白菜キムチ（大）",
  "price": 480,
  "unit": ""
 },
 {
  "cat": "野菜系",
  "name": "白菜キムチ（特大）",
  "price": 1280,
  "unit": ""
 },
 {
  "cat": "野菜系",
  "name": "白菜キムチ（株売り）",
  "price": "1,600円/kg",
  "unit": ""
 },
 {
  "cat": "その他①",
  "name": "チャンジャ（小）",
  "price": 250,
  "unit": ""
 },
 {
  "cat": "その他①",
  "name": "チャンジャ（大）",
  "price": 480,
  "unit": ""
 },
 {
  "cat": "その他①",
  "name": "チャンジャ（特大）",
  "price": 1500,
  "unit": ""
 },
 {
  "cat": "野菜系",
  "name": "カクテキ",
  "price": 300,
  "unit": ""
 },
 {
  "cat": "野菜系",
  "name": "ながいもキムチ",
  "price": 350,
  "unit": ""
 },
 {
  "cat": "野菜系",
  "name": "トマトキムチ",
  "price": 300,
  "unit": ""
 },
 {
  "cat": "野菜系",
  "name": "セロリキムチ",
  "price": 300,
  "unit": ""
 },
 {
  "cat": "野菜系",
  "name": "青ネギキムチ",
  "price": 250,
  "unit": ""
 },
 {
  "cat": "野菜系",
  "name": "ニラキムチ",
  "price": 400,
  "unit": ""
 },
 {
  "cat": "野菜系",
  "name": "オクラキムチ",
  "price": 350,
  "unit": ""
 },
 {
  "cat": "野菜系",
  "name": "キャベツキムチ",
  "price": 380,
  "unit": ""
 },
 {
  "cat": "野菜系",
  "name": "ニンニクキムチ",
  "price": 350,
  "unit": ""
 },
 {
  "cat": "野菜系",
  "name": "らっきょうキムチ",
  "price": 350,
  "unit": ""
 },
 {
  "cat": "野菜系",
  "name": "ザーサイキムチ",
  "price": 350,
  "unit": ""
 },
 {
  "cat": "その他①",
  "name": "イカキムチ",
  "price": 600,
  "unit": ""
 },
 {
  "cat": "その他①",
  "name": "タコキムチ",
  "price": 600,
  "unit": ""
 },
 {
  "cat": "その他①",
  "name": "たらこキムチ",
  "price": 550,
  "unit": ""
 },
 {
  "cat": "その他①",
  "name": "塩辛キムチ",
  "price": 350,
  "unit": ""
 },
 {
  "cat": "その他①",
  "name": "クラゲチャンジャ",
  "price": 350,
  "unit": ""
 },
 {
  "cat": "その他①",
  "name": "サキイカキムチ",
  "price": 400,
  "unit": ""
 },
 {
  "cat": "その他①",
  "name": "ほたて貝ひもキムチ",
  "price": 400,
  "unit": ""
 },
 {
  "cat": "その他①",
  "name": "もずくキムチ",
  "price": 440,
  "unit": ""
 },
 {
  "cat": "その他②",
  "name": "豚足（酢みそ付）",
  "price": 550,
  "unit": ""
 },
 {
  "cat": "その他②",
  "name": "豚足2本（酢みそなし）",
  "price": 750,
  "unit": ""
 },
 {
  "cat": "その他②",
  "name": "豚足2本（カット済み）（酢みそなし）",
  "price": 900,
  "unit": ""
 },
 {
  "cat": "その他②",
  "name": "豚耳（酢みそ付）",
  "price": 400,
  "unit": ""
 },
 {
  "cat": "その他②",
  "name": "酢ミソ（中）",
  "price": 250,
  "unit": ""
 },
 {
  "cat": "その他②",
  "name": "酢ミソ（大）",
  "price": 450,
  "unit": ""
 },
 {
  "cat": "その他②",
  "name": "ハマジャーキー",
  "price": 600,
  "unit": ""
 },
 {
  "cat": "肉系",
  "name": "国産牛 牛すじ",
  "price": 990,
  "unit": ""
 },
 {
  "cat": "肉系",
  "name": "国産牛 牛テール",
  "price": "1,700円～/kg",
  "unit": "＋消費税"
 },
 {
  "cat": "肉系",
  "name": "国産牛 上小肉",
  "price": "4,000円～/kg",
  "unit": "＋消費税"
 },
 {
  "cat": "肉系",
  "name": "国産牛 オトシ",
  "price": "4,000円～/kg",
  "unit": "＋消費税"
 },
 {
  "cat": "肉系",
  "name": "国産牛 カイノミ",
  "price": null,
  "unit": ""
 },
 {
  "cat": "肉系",
  "name": "国産牛 ホホ",
  "price": "1,700円～/kg",
  "unit": "＋消費税"
 },
 {
  "cat": "肉系",
  "name": "国産牛 アキレス",
  "price": "1,200円～/kg",
  "unit": "＋消費税"
 },
 {
  "cat": "肉系",
  "name": "国産ハーブ豚 肩ロース",
  "price": null,
  "unit": ""
 },
 {
  "cat": "肉系",
  "name": "国産ハーブ豚 バラ",
  "price": null,
  "unit": ""
 }
];
