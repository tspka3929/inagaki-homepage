// ★受信用メールアドレスを設定してください（FormSubmit経由で届きます）
var MAIL_TO = "info@example.com";

var f = document.getElementById("f");
var note = document.getElementById("note");
function toggleTel() {
  var ok = f.querySelector("input[name='電話連絡']:checked").value === "可";
  document.getElementById("telbox").style.display = ok ? "block" : "none";
}
f.addEventListener("change", toggleTel);
toggleTel();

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
