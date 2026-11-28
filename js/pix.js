/* =====================================================
   Mensalidade Fácil | Pix "copia e cola" (BR Code estático)
   Gera o código no padrão do Banco Central, com CRC16.
   Não precisa de internet nem de conta em nenhum serviço:
   o dinheiro cai direto na chave Pix do dono.
   ===================================================== */
var Pix = (function () {
  function crc16(s) {
    var crc = 0xFFFF;
    for (var i = 0; i < s.length; i++) {
      crc ^= s.charCodeAt(i) << 8;
      for (var j = 0; j < 8; j++) crc = (crc & 0x8000) ? ((crc << 1) ^ 0x1021) & 0xFFFF : (crc << 1) & 0xFFFF;
    }
    return crc.toString(16).toUpperCase().padStart(4, "0");
  }
  function tlv(id, v) { v = String(v); return id + String(v.length).padStart(2, "0") + v; }
  function limpa(s, max) {
    return String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^A-Za-z0-9 ]/g, "").toUpperCase().trim().slice(0, max);
  }
  /* tipo: "celular" | "cpf" | "cnpj" | "email" | "aleatoria" */
  function normalizaChave(c, tipo) {
    c = String(c || "").trim(); var d = c.replace(/\D/g, "");
    if (tipo === "celular") { if (d.length >= 12 && d.slice(0, 2) === "55") d = d.slice(2); return "+55" + d; }
    if (tipo === "cpf" || tipo === "cnpj") return d;
    if (tipo === "email") return c.toLowerCase();
    return c.toLowerCase();
  }
  function chaveOk(c, tipo) {
    c = String(c || "").trim(); var d = c.replace(/\D/g, "");
    if (tipo === "celular") return d.length === 10 || d.length === 11 || ((d.length === 12 || d.length === 13) && d.slice(0, 2) === "55");
    if (tipo === "cpf") return d.length === 11;
    if (tipo === "cnpj") return d.length === 14;
    if (tipo === "email") return /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(c);
    return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(c);
  }
  function payload(o) {
    var chave = normalizaChave(o.chave, o.tipo), conta = tlv("00", "br.gov.bcb.pix") + tlv("01", chave);
    var p = tlv("00", "01") + tlv("26", conta) + tlv("52", "0000") + tlv("53", "986");
    if (o.valor > 0) p += tlv("54", Number(o.valor).toFixed(2));
    p += tlv("58", "BR") + tlv("59", limpa(o.nome, 25) || "RECEBEDOR") + tlv("60", limpa(o.cidade, 15) || "BRASIL");
    p += tlv("62", tlv("05", limpa(o.txid, 25).replace(/ /g, "") || "***"));
    p += "6304";
    return p + crc16(p);
  }
  return { payload: payload, crc16: crc16, chaveOk: chaveOk, normalizaChave: normalizaChave, limpa: limpa };
})();
if (typeof module !== "undefined") module.exports = Pix;
