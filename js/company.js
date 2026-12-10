// 受信用メールアドレス（FormSubmit経由で届きます）※仮の宛先
// 最初の送信で、このアドレスにFormSubmitから確認メールが届くので、有効化してください
var MAIL_TO = "tspka3929@gmail.com";

var f = document.getElementById("f");
var note = document.getElementById("note");
// 電話連絡「可」のときは、電話番号と電話可能な曜日（1つ以上）を必須にする
function toggleTel() {
  var ok = f.querySelector("input[name='電話連絡']:checked").value === "可";
  document.getElementById("telbox").style.display = ok ? "block" : "none";
  f.querySelector("input[name='電話番号']").required = ok;
  var days = f.querySelectorAll("input[name='曜日']");
  var any = f.querySelector("input[name='曜日']:checked");
  days[0].setCustomValidity(ok && !any ? "電話可能な曜日を1つ以上選んでください。" : "");
}
f.addEventListener("change", toggleTel);
toggleTel();

// 電話可能な曜日：「いつでも」を選んだら、ほかの曜日は外す（ほかの曜日を選んだら「いつでも」を外す）
f.addEventListener("change", function (e) {
  var t = e.target;
  if (t.name !== "曜日" || !t.checked) return;
  f.querySelectorAll("input[name='曜日']").forEach(function (c) {
    if (c !== t && (t.value === "いつでも" || c.value === "いつでも")) c.checked = false;
  });
});

f.addEventListener("submit", function (e) {
  e.preventDefault();
  var d = new FormData(f), data = {};
  d.forEach(function (v, k) { if (k !== "曜日") data[k] = v; });
  data["曜日"] = d.getAll("曜日").join("・") || "指定なし";
  if (data["電話連絡"] !== "可") { delete data["電話番号"]; delete data["時間帯"]; delete data["曜日"]; }
  data["_subject"] = "【HPお問い合わせ】" + data["お名前"];
  data["_captcha"] = "false";
  data["_template"] = "table";
  var btn = f.querySelector("button");
  btn.disabled = true; note.textContent = "送信中です…";
  fetch("https://formsubmit.co/ajax/" + MAIL_TO, {
    method: "POST",
    headers: { "Content-Type": "application/json", "Accept": "application/json" },
    body: JSON.stringify(data)
  }).then(function (r) { return r.json(); }).then(function (j) {
    if (j.success === "true" || j.success === true) {
      note.textContent = "送信しました。お問い合わせありがとうございます。";
      f.reset(); toggleTel();
    } else { throw new Error(); }
  }).catch(function () {
    note.textContent = "送信に失敗しました。時間をおいて再度お試しください。";
  }).then(function () { btn.disabled = false; });
});
