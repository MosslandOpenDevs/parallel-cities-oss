import { simulateArea } from "./skyline-model.js";
let compare;
self.onmessage = ({data}) => {
  const {nodes, district, id, ratio, sensitivity, closed} = data;
  if (nodes) compare = simulateArea(nodes, district);
  self.postMessage({id, result:compare(ratio, sensitivity, closed)});
};
