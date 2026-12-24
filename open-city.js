/** An error with its sentence in Korean, English and Japanese. */
const fault = (...say) => Object.assign(Error(say[1]), { say });
// Optional Open City Jamsil sel.json interchange format. Never retain names or source IDs.
/** `roof` is the highest roof in metres that is accepted. */
export function readJamsil(input, roof = 1000) {
  const rows = input?.map?.b;
  if (!Array.isArray(rows) || !rows.length || rows.length > 1500)
    throw fault(
      "잠실 map.b 배열에 1~1,500개 형상이 필요합니다.",
      "The Jamsil array map.b needs 1 to 1,500 shapes.",
      "蚕室のmap.b配列には1~1,500個の形が必要です。");
  let points = 0;
  return rows.map((row, i) => {
    const invalid = () => { throw fault(
      (i+1)+"번째 형상의 높이·윤곽·잠실 좌표를 확인하세요.",
      "Check the height, outline and Jamsil coordinates of shape "+(i+1)+".",
      (i+1)+"番目の形の高さ・輪郭・蚕室の座標を確認してください。"); };
    if (!Array.isArray(row)) invalid();
    const [, , , , h, base, src, poly] = row;
    if (![h,base].every(Number.isFinite) || base < 0 || h <= base || h > roof ||
        ![0,1,2].includes(src) || !Array.isArray(poly) ||
        poly.length < 6 || poly.length % 2 || poly.length > 2048 ||
        (points += poly.length/2) > 50000) invalid();
    const p = poly.map((x,j) => {
      if (!Number.isFinite(x) || Math.abs(x)>1200) invalid();
      return Math.round((x+(j%2 ? 1444.3 : 132.45))*10)/10;
    });
    let area = 0;
    for(let j=0;j<p.length;j+=2) {
      const k=(j+2)%p.length;
      area += p[j]*p[k+1]-p[k]*p[j+1];
    }
    if (Math.abs(area)<0.01) invalid();
    return [h,base,src,p];
  });
}

export function example(rows) {
  return {map:{b:rows.map(([h,base,src,p],i)=>[
    i+1,"",0,0,h,base,src,
    p.map((x,j)=>+(x-(j%2 ? 1444.3 : 132.45)).toFixed(2))
  ])}};
}
