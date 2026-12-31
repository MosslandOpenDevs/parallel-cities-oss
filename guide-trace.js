// Only the trip slug and six anonymous choices can follow a return link.
export function tripSuffix(params) {
  const course = params.get("trip"),
    picks = params.get("picks");
  if (
    params.get("from") !== "guide" ||
    !/^[a-z]{3,12}$/.test(course || "") ||
    !/^[abc-]{6}$/.test(picks || "")
  )
    return "";
  return "&trip=" + course + "&picks=" + picks + "&details=1";
}
export function cartSuffix(params) {
  return params.get("from") === "guide" &&
    params.get("story") === "cart-melbourne"
    ? "&from=guide&story=cart-melbourne&side=" +
        (params.get("side") === "1" ? 1 : 0) +
        tripSuffix(params)
    : "";
}
