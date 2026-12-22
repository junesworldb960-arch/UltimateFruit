
"use strict";
const Engine = (() => {
  const signs = {"+":"+","-":"−","*":"×","/":"÷"};
  const operators = Object.keys(signs);
  function gcd(a, b) {
    a = Math.abs(a);
    while (b) [a,b] = [b,a % b];
    return a || 1;
  }
  function fraction(n, d = 1) {
    if (d < 0) [n,d] = [-n,-d];
    const factor = gcd(n,d);
    return {n:n/factor,d:d/factor};
  }
  function leaf(n) {
    return {value:fraction(n), n, key:String(n), cost:0};
  }
  function parts(node, group, flip = false) {
    if (node.group !== group) return [[node.key, flip]];
    return node.parts.map(([key, inverted]) => [key, inverted !== flip]);
  }
  function combine(a, op, b) {
    const x = a.value;
    const y = b.value;
    if (op === "/" && y.n === 0) return null;
    const value = op === "*" ? fraction(x.n*y.n,x.d*y.d)
      : op === "/" ? fraction(x.n*y.d,x.d*y.n)
      : fraction(x.n*y.d + (op === "+" ? 1 : -1)*y.n*x.d,x.d*y.d);
    const group = op === "+" || op === "-" ? "sum" : "product";
    const flipped = op === "-" || op === "/";
    const entries = [...parts(a,group), ...parts(b,group,flipped)];
    // Adding or subtracting the same zero and multiplying or dividing by the
    // same one are equivalent. Normalize these even inside a chain.
    const groupParts = entries;
    groupParts.sort(([aKey,aFlip],[bKey,bFlip]) => aKey.localeCompare(bKey) || aFlip-bFlip);
    const key = group + "(" + groupParts.map(([name,inverted]) => (inverted ? "!" : "") + name).join(",") + ")";
    const penalty = (value.d !== 1 ? 3 : 0) + (value.n < 0 ? 1 : 0);
    return {value,a,b,op,group,parts:groupParts,key,cost:a.cost+b.cost+penalty};
  }
  function format(node, parent, right = false) {
    if (!node.op) return String(node.n);
    const low = node.group === "sum";
    const parens = parent && ((low && parent.group !== "sum") ||
      (right && (parent.op === "-" || parent.op === "/") && node.group === parent.group));
    const written = format(node.a,node) + " " + signs[node.op] + " " + format(node.b,node,true);
    return parens ? "(" + written + ")" : written;
  }
  function orderedPairMoves(nodes, visit) {
    for (let i=0;i<nodes.length;i++) {
      for (let j=i+1;j<nodes.length;j++) {
        const remaining = nodes.filter((_,index) => index !== i && index !== j);
        for (const op of operators) {
          visit(nodes[i],op,nodes[j],remaining);
          if (op === "-" || op === "/") visit(nodes[j],op,nodes[i],remaining);
        }
      }
    }
  }
  const solveCache=new Map();
  function solve(numbers,target = 24) {
    const cacheKey=numbers.slice().sort((a,b)=>a-b).join(',')+'|'+target;
    if(solveCache.has(cacheKey)){const hit=solveCache.get(cacheKey);solveCache.delete(cacheKey);solveCache.set(cacheKey,hit);return hit.slice();}
    const solutions = new Map();
    function search(nodes) {
      if (nodes.length === 1) {
        const node = nodes[0];
        if (node.value.n !== target*node.value.d) return;
        const previous = solutions.get(node.key);
        if (!previous || node.cost < previous.cost ||
          (node.cost === previous.cost && format(node).length < format(previous).length)) solutions.set(node.key,node);
        return;
      }
      orderedPairMoves(nodes,(a,op,b,remaining) => {
        const result = combine(a,op,b);
        if (result) search([...remaining,result]);
      });
    }
    search(numbers.map(leaf));
    const result=Array.from(solutions.values()).sort((a,b) => a.cost-b.cost || format(a).length-format(b).length || format(a).localeCompare(format(b)));
    solveCache.set(cacheKey,result);if(solveCache.size>48)solveCache.delete(solveCache.keys().next().value);return result.slice();
  }
  function hint(slots, excluded,target = 24) {
    const nodes = slots.flatMap((node,index) => node ? [{node,index}] : []);
    let best;
    function search(items, first) {
      if (items.length === 1) {
        const node = items[0].node;
        if (node.value.n === target*node.value.d && !excluded.has(node.key) && (!best || node.cost < best.cost)) {
          best = {...first,cost:node.cost};
        }
        return;
      }
      orderedPairMoves(items,(a,op,b,remaining) => {
        const node = combine(a.node,op,b.node);
        if (node) search([...remaining,{node}],first || {a:a.index,op,b:b.index});
      });
    }
    search(nodes,null);
    return best;
  }
  function valueText({n,d}) { return d === 1 ? String(n) : n + "/" + d; }
  return {signs,operators,leaf,combine,solve,hint,format,valueText};
})();
if (typeof module !== "undefined") module.exports = Engine;
