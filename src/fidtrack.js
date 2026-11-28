/*
 * fidtrack.js : portage JavaScript du coeur de libfidtrack (reacTIVision).
 *
 * D'après libfidtrack, Copyright (C) 2004 Ross Bencina,
 * Maintainer (C) 2005-2022 Martin Kaltenbrunner.
 * Licence : GNU LGPL 2.1 ou ultérieure (comme l'original).
 *
 * Chaîne : niveaux de gris -> seuillage Bernsen par tuiles -> segmentation
 * en graphe d'adjacence de régions -> recherche des racines -> chaîne de
 * profondeur "left heavy" -> identifiant amoeba.
 * Les symboles amoeba sont sous CC BY-NC-SA (Kaltenbrunner & Bencina).
 */
(function (global) {
  'use strict';

  const BLACK = 0, WHITE = 255;
  const FREE = 1, ADJ_ROOT = 2, SATURATED = 4, FRAGMENTED = 8, FUZZY = 16, ROOT = 32;
  const NOT_TRAVERSED = -1, TRAVERSED = -2, TRAVERSING = -3;
  const INVALID_ID = -1, FUZZY_ID = -2, YAMA_COUNT = 5, YAMA_ID = -5;
  const LEAF_GATE_SIZE = 2;

  const DEFAULT_TREES = ["w0122222212212121111","w0122212221222121111","w0122212221221221111","w0122212221212121111","w0122222212221211111","w0122221221221221111","w0122212212212211111","w0122221222122121111","w0122222222212111111","w0122221221212121111","w0122222122221211111","w0122221222122211111","w0122222222222121111","w0122221212121211111","w0122222121212121111","w0122222121212111111","w0122212212212121111","w0122222212222211111","w0122222212212211111","w0122221222121211111","w0122222221221221111","w0122222122222121111","w0122222222212211111","w0122212212121211111","w0122222212222121111","w0122122122121211111","w0122222212121211111","w0122222222122211111","w0122221221221211111","w0122222222222211111","w0122222122212111111","w0122212221212111111","w0122222122122111111","w0122212121212121111","w0122222221212111111","w0122222221221211111","w0122222212222111111","w0122222221222211111","w0122212212212111111","w0122222212221221111","w0122221222122111111","w0122222222122121111","w0122221222212111111","w0122222222122111111","w0122222222222221111","w0122222122212121111","w0122222122122121111","w0122222222121211111","w0122212221221211111","w0121212121212121111","w0122222222212221111","w0122222222221211111","w0122222222121111111","w0122222221222221111","w0122222222222111111","w0122222212212111111","w0122222212222221111","w0122222221212121111","w0122221222212211111","w0122121212121211111","w0122222221222121111","w0122222221222111111","w0122222122221221111","w0122122122122111111","w0122221222212121111","w0122222122212221111","w0122222122212211111","w0122222222221221111","w0122221221221111111","w0122212121212111111","w0122221222212221111","w0122212221221111111","w0122222222122221111","w0122221212121111111","w0122122121212121111","w0121212121212111111","w0122212221222111111","w0122222222221111111","w0122221221212111111","w0122222222212121111","w0122222212221111111","w0122221222211111111","w0122122122122121111","w0122221222121111111","w0122222122121211111","w0122222122211111111","w0122222221221111111","w0122222122222111111","w0122122121212111111","w0122222212211111111","w0122222222211111111","w0122222222111111111","w0122222221211111111","w0122222122221111111","w0122212212121111111","w0122222122121111111","w0122222122111111111","w0122222121211111111","w0122222212121111111","w0122222221111111111","w0122222212111111111","w0122221222111111111","w0122212221211111111","w0122221221211111111","w0122122122121111111","w0122212212211111111","w0122121212121111111","w0122212121211111111","b0122222212212121111","b0122212221222121111","b0122212221221221111","b0122212221212121111","b0122222212221211111","b0122221221221221111","b0122212212212211111","b0122221222122121111","b0122222222212111111","b0122221221212121111","b0122222122221211111","b0122221222122211111","b0122222222222121111","b0122221212121211111","b0122222121212121111","b0122222121212111111","b0122212212212121111","b0122222212222211111","b0122222212212211111","b0122221222121211111","b0122222221221221111","b0122222122222121111","b0122222222212211111","b0122212212121211111","b0122222212222121111","b0122122122121211111","b0122222212121211111","b0122222222122211111","b0122221221221211111","b0122222222222211111","b0122222122212111111","b0122212221212111111","b0122222122122111111","b0122212121212121111","b0122222221212111111","b0122222221221211111","b0122222212222111111","b0122222221222211111","b0122212212212111111","b0122222212221221111","b0122221222122111111","b0122222222122121111","b0122221222212111111","b0122222222122111111","b0122222222222221111","b0122222122212121111","b0122222122122121111","b0122222222121211111","b0122212221221211111","b0121212121212121111","b0122222222212221111","b0122222222221211111","b0122222222121111111","b0122222221222221111","b0122222222222111111","b0122222212212111111","b0122222212222221111","b0122222221212121111","b0122221222212211111","b0122121212121211111","b0122222221222121111","b0122222221222111111","b0122222122221221111","b0122122122122111111","b0122221222212121111","b0122222122212221111","b0122222122212211111","b0122222222221221111","b0122221221221111111","b0122212121212111111","b0122221222212221111","b0122212221221111111","b0122222222122221111","b0122221212121111111","b0122122121212121111","b0121212121212111111","b0122212221222111111","b0122222222221111111","b0122221221212111111","b0122222222212121111","b0122222212221111111","b0122221222211111111","b0122122122122121111","b0122221222121111111","b0122222122121211111","b0122222122211111111","b0122222221221111111","b0122222122222111111","b0122122121212111111","b0122222212211111111","b0122222222211111111","b0122222222111111111","b0122222221211111111","b0122222122221111111","b0122212212121111111","b0122222122121111111","b0122222122111111111","b0122222121211111111","b0122222212121111111","b0122222221111111111","b0122222212111111111","b0122221222111111111","b0122212221211111111","b0122221221211111111","b0122122122121111111","b0122212212211111111","b0122121212121111111","b0122212121211111111"];

  /* ---------------------------------------------------------------- */
  /* Table chaîne d'arbre -> identifiant                              */

  function buildTreeIdMap(trees) {
    const map = new Map();
    map.set('w012211', YAMA_ID);
    let minNode = 0x7fff, maxNode = 0, minDepth = 0x7fff, maxDepth = 0, minDeepLeafs = 0x7fff;
    let id = 0;
    for (const s of trees) {
      const thisId = id++;
      if (map.has(s)) continue;
      map.set(s, thisId);
      const len = s.length - 1;
      if (len < minNode) minNode = len;
      if (len > maxNode) maxNode = len;
      let d = 0;
      for (let i = 1; i < s.length; i++) d = Math.max(d, s.charCodeAt(i) - 48);
      let deep = 0;
      for (let i = 1; i < s.length; i++) if (s.charCodeAt(i) - 48 === d) deep++;
      if (d < minDepth) minDepth = d;
      if (d > maxDepth) maxDepth = d;
      if (deep < minDeepLeafs) minDeepLeafs = deep;
    }
    return { map, minNode, maxNode, minDepth, maxDepth, maxAdjacencies: maxNode, minDeepLeafs };
  }

  /* ---------------------------------------------------------------- */
  /* Seuillage Bernsen par tuiles (tiled_bernsen_threshold.c)          */

  class Thresholder {
    constructor(width, height, tile) {
      this.w = width; this.h = height; this.tile = tile;
      this.first = tile >> 1;
      this.fullSpans = ((width - this.first) / tile) | 0;
      this.lastVec = width - this.first - this.fullSpans * tile;
      this.mmW = this.fullSpans + 2;
      this.firstBlockH = tile >> 1;
      this.fullBlocks = ((height - this.firstBlockH) / tile) | 0;
      this.lastBlockH = height - this.firstBlockH - this.fullBlocks * tile;
      this.mmH = this.fullBlocks + 2;
      this.thW = ((width / tile) | 0) + 1;
      this.thH = ((height / tile) | 0) + 1;
      this.minmax = new Uint8Array(this.mmW * this.mmH * 2);
      this.thresh = new Uint8Array(this.thW * this.thH);
    }

    _span(mm, mi, src, si, count) {
      let min = mm[mi], max = mm[mi + 1];
      for (let i = 0; i < count; i++) {
        const v = src[si + i];
        if (v < min) min = v; else if (v > max) max = v;
      }
      mm[mi] = min; mm[mi + 1] = max;
    }

    _line(mi, src, si) {
      const mm = this.minmax, t = this.tile;
      this._span(mm, mi, src, si, this.first);
      si += this.first; mi += 2;
      for (let k = 0; k < this.fullSpans; k++) { this._span(mm, mi, src, si, t); mi += 2; si += t; }
      this._span(mm, mi, src, si, this.lastVec);
    }

    _initRow(mi) {
      const mm = this.minmax;
      for (let k = 0; k < this.mmW; k++) { mm[mi + 2 * k] = 255; mm[mi + 2 * k + 1] = 0; }
    }

    run(src, dest, contrast) {
      const w = this.w, t = this.tile, mm = this.minmax, th = this.thresh;
      let mi = 0, si = 0;
      const rowStride = 2 * this.mmW;
      // min / max par tuile décalée d'une demi-tuile
      this._initRow(mi);
      for (let i = 0; i < this.firstBlockH; i++) { this._line(mi, src, si); si += w; }
      mi += rowStride;
      for (let b = 0; b < this.fullBlocks; b++) {
        this._initRow(mi);
        for (let j = 0; j < t; j++) { this._line(mi, src, si); si += w; }
        mi += rowStride;
      }
      this._initRow(mi);
      for (let i = 0; i < this.lastBlockH; i++) { this._line(mi, src, si); si += w; }

      // seuil par tuile alignée : moyenne min/max sur 2x2 tuiles décalées
      let ti = 0, a = 0;
      for (let r = 0; r < this.thH; r++) {
        let pa = a, pb = a + rowStride;
        for (let c = 0; c < this.thW; c++) {
          let minA = mm[pa], maxA = mm[pa + 1];
          if (mm[pa + 2] < minA) minA = mm[pa + 2];
          if (mm[pa + 3] > maxA) maxA = mm[pa + 3];
          pa += 2;
          let minB = mm[pb], maxB = mm[pb + 1];
          if (mm[pb + 2] < minB) minB = mm[pb + 2];
          if (mm[pb + 3] > maxB) maxB = mm[pb + 3];
          pb += 2;
          if (minB < minA) minA = minB;
          if (maxB > maxA) maxA = maxB;
          const test = (minA + maxA) >> 1;
          if (maxA - minA < contrast) th[ti++] = test < 128 ? WHITE : BLACK;
          else th[ti++] = test;
        }
        a += rowStride;
      }

      // application
      let di = 0, trow = 0;
      for (let j = 0; j < this.h; j += t) {
        const tileH = (j + t > this.h) ? this.h - j : t;
        for (let k = 0; k < tileH; k++) {
          let tp = trow;
          for (let m = 0; m < w; m += t) {
            const tt = th[tp++];
            const tileW = (m + t > w) ? w - m : t;
            for (let n = 0; n < tileW; n++, di++) dest[di] = src[di] > tt ? WHITE : BLACK;
          }
        }
        trow += this.thW;
      }
    }
  }

  /* ---------------------------------------------------------------- */
  /* Segmentation (segment.c)                                          */

  function newRegionObject(maxAdj) {
    return {
      colour: 0, left: 0, top: 0, right: 0, bottom: 0, flags: 0,
      level: NOT_TRAVERSED, depth: 0, childrenVisited: 0, descendentCount: 0x7fff,
      depthString: null, adj: new Array(maxAdj), adjCount: 0, next: null,
    };
  }

  class Segmenter {
    constructor(width, height, maxAdj) {
      this.w = width; this.h = height; this.maxAdj = maxAdj;
      this.regions = []; this.regionCount = 0; this.freed = null;
      this.refs = []; this.refCount = 0;
      this.rowA = new Array(width); this.rowB = new Array(width);
    }

    newRegion(x, y, colour) {
      let r;
      if (this.freed) { r = this.freed; this.freed = r.next; }
      else {
        r = this.regions[this.regionCount];
        if (!r) r = this.regions[this.regionCount] = newRegionObject(this.maxAdj);
        this.regionCount++;
      }
      r.colour = colour; r.left = r.right = x; r.top = r.bottom = y;
      r.flags = 0; r.level = NOT_TRAVERSED; r.depth = 0; r.childrenVisited = 0;
      r.descendentCount = 0x7fff; r.adjCount = 0; r.depthString = null;
      let ref = this.refs[this.refCount];
      if (!ref) ref = this.refs[this.refCount] = { region: null, redirect: null };
      this.refCount++;
      ref.redirect = ref; ref.region = r;
      return ref;
    }

    static resolve(ref) {
      if (ref.redirect !== ref) {
        let res = ref;
        while (res.redirect !== res) res = res.redirect;
        ref.redirect = res;
        return res;
      }
      return ref;
    }

    static isAdjacent(r1, r2) {
      if (r1.adjCount > r2.adjCount) { const t = r1; r1 = r2; r2 = t; }
      for (let i = 0; i < r1.adjCount; i++) if (r1.adj[i] === r2) return true;
      return false;
    }

    static removeAdjacentFrom(r1, r2) {
      for (let i = 0; i < r1.adjCount; i++) {
        if (r1.adj[i] === r2) { r1.adj[i] = r1.adj[--r1.adjCount]; return; }
      }
    }

    static makeSaturated(r1) {
      for (let i = 0; i < r1.adjCount; i++) {
        const a = r1.adj[i];
        Segmenter.removeAdjacentFrom(a, r1);
        a.flags |= FRAGMENTED;
      }
      r1.adjCount = 0;
      r1.flags |= SATURATED;
    }

    makeAdjacent(r1, r2) {
      if (Segmenter.isAdjacent(r1, r2)) return;
      const max = this.maxAdj;
      if (r1.flags & SATURATED) r2.flags |= FRAGMENTED;
      else if (r2.flags & SATURATED) r1.flags |= FRAGMENTED;
      else if (r1.adjCount === max) {
        Segmenter.makeSaturated(r1);
        r2.flags |= FRAGMENTED;
        if (r2.adjCount === max) { Segmenter.makeSaturated(r2); r1.flags |= FRAGMENTED; }
      } else if (r2.adjCount === max) {
        Segmenter.makeSaturated(r2);
        r1.flags |= FRAGMENTED;
      } else {
        r1.adj[r1.adjCount++] = r2;
        r2.adj[r2.adjCount++] = r1;
      }
    }

    mergeRegions(r1, r2) {
      if (r1.flags & SATURATED) {
        Segmenter.makeSaturated(r2);
        if (r2.flags & SATURATED) Segmenter.makeSaturated(r1);
      } else if (r2.flags & SATURATED) {
        Segmenter.makeSaturated(r1);
      } else {
        for (let i = 0; i < r2.adjCount; i++) {
          const a = r2.adj[i];
          if (Segmenter.isAdjacent(a, r1)) {
            Segmenter.removeAdjacentFrom(a, r2);
            r2.adj[i] = r2.adj[--r2.adjCount];
          }
        }
        if (r1.adjCount + r2.adjCount > this.maxAdj) {
          Segmenter.makeSaturated(r1);
          Segmenter.makeSaturated(r2);
        } else {
          for (let i = 0; i < r2.adjCount; i++) {
            const a = r2.adj[i];
            for (let k = 0; k < a.adjCount; k++) if (a.adj[k] === r2) { a.adj[k] = r1; break; }
            r1.adj[r1.adjCount++] = a;
          }
          r2.adjCount = 0;
        }
      }
      r1.flags |= r2.flags;
      if (r2.left < r1.left) r1.left = r2.left;
      if (r2.top < r1.top) r1.top = r2.top;
      if (r2.right > r1.right) r1.right = r2.right;
      if (r2.bottom > r1.bottom) r1.bottom = r2.bottom;
    }

    step(src) {
      const W = this.w, H = this.h, resolve = Segmenter.resolve;
      let cur = this.rowA, prev = this.rowB;
      this.refCount = 0; this.regionCount = 0; this.freed = null;

      // première ligne
      cur[0] = this.newRegion(0, 0, src[0]);
      cur[0].region.flags |= ADJ_ROOT;
      for (let x = 1, i = 1; x < W; x++, i++) {
        if (src[i] === src[i - 1]) cur[x] = cur[x - 1];
        else {
          cur[x] = this.newRegion(x, 0, src[i]);
          cur[x].region.flags |= ADJ_ROOT;
          this.makeAdjacent(cur[x].region, cur[x - 1].region);
        }
      }

      for (let y = 1; y < H; y++) {
        const tmp = prev; prev = cur; cur = tmp;
        let i = y * W;

        // bord gauche
        prev[0] = resolve(prev[0]);
        if (src[i] === prev[0].region.colour) cur[0] = prev[0];
        else {
          cur[0] = this.newRegion(0, y, src[i]);
          cur[0].region.flags |= ADJ_ROOT;
          this.makeAdjacent(cur[0].region, prev[0].region);
        }
        i++;

        let x = 1;
        for (; x < W; x++, i++) {
          prev[x] = resolve(prev[x]);
          if (src[i] === src[i - 1]) {
            cur[x] = cur[x - 1];
            if (cur[x] !== prev[x] && src[i] === prev[x].region.colour) {
              // fusion de la région courante dans celle du dessus
              const p = prev[x], c = cur[x];
              this.mergeRegions(p.region, c.region);
              c.region.flags = FREE;
              c.region.next = this.freed;
              this.freed = c.region;
              c.region = null;
              c.redirect = p;
              cur[x] = p;
            }
          } else {
            const west = cur[x - 1].region;
            if (west.right < x - 1) west.right = x - 1;
            if (src[i] === prev[x].region.colour) {
              cur[x] = prev[x];
              cur[x].region.bottom = y;
            } else {
              cur[x] = this.newRegion(x, y, src[i]);
              this.makeAdjacent(cur[x].region, prev[x].region);
            }
          }
        }
        // bord droit
        cur[W - 1].region.flags |= ADJ_ROOT;
      }

      for (let x = 0; x < W; x++) {
        cur[x] = resolve(cur[x]);
        cur[x].region.flags |= ADJ_ROOT;
      }
    }
  }

  /* ---------------------------------------------------------------- */
  /* Recherche et décodage des fiducials (fidtrackX.c)                 */

  function calculateAngle(dx, dy) {
    let r = Math.atan2(dy, dx) - Math.PI * 0.5;
    if (r < 0) r += 2 * Math.PI;
    return r;
  }

  function depthStringCmp(a, b) {
    const sa = a.depthString, sb = b.depthString;
    if (!sa) return sb ? 1 : 0;
    if (!sb) return -1;
    return sa < sb ? 1 : (sa > sb ? -1 : 0); // ordre "left heavy" (strcmp inversé)
  }

  // distance d'édition (Levenshtein) avec arrêt anticipé
  function editDistance(a, b, cap) {
    const n = a.length, m = b.length;
    if (Math.abs(n - m) >= cap) return cap;
    let prev = new Array(m + 1), cur = new Array(m + 1);
    for (let j = 0; j <= m; j++) prev[j] = j;
    for (let i = 1; i <= n; i++) {
      cur[0] = i; let rowMin = i;
      for (let j = 1; j <= m; j++) {
        const c = a.charCodeAt(i - 1) === b.charCodeAt(j - 1) ? 0 : 1;
        cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + c);
        if (cur[j] < rowMin) rowMin = cur[j];
      }
      if (rowMin >= cap) return cap;
      const t = prev; prev = cur; cur = t;
    }
    return prev[m];
  }

  class FidTracker {
    /* opts : { tile: 10, gradient: 32, tolerant: false, trees } */
    constructor(width, height, opts) {
      if (Array.isArray(opts)) opts = { trees: opts };
      opts = opts || {};
      const t = buildTreeIdMap(opts.trees || DEFAULT_TREES);
      this.tolerant = !!opts.tolerant;
      this.tree = t;
      this.w = width; this.h = height;
      this.minTargetCount = t.minNode - 1;
      this.maxTargetCount = t.maxNode - 1;
      this.minTargetRange = Math.max(3, this.minTargetCount - 2);
      this.minDepth = t.minDepth;
      this.maxDepth = t.maxDepth;
      this.minLeafs = t.minDeepLeafs - 1;
      this.gray = new Uint8Array(width * height);
      this.bin = new Uint8Array(width * height);
      this.thresholder = new Thresholder(width, height, opts.tile || 10); // 10 = réglage par défaut de reacTIVision
      // mode tolérant : accepte quelques nœuds parasites (poussières, reflets, bords flous)
      this.candMax = this.maxTargetCount + (this.tolerant ? 8 : 0);
      this.walkDepth = this.maxDepth + (this.tolerant ? 1 : 0);
      this.segmenter = new Segmenter(width, height, t.maxAdjacencies + (this.tolerant ? 16 : 0));
      this.gradient = opts.gradient != null ? opts.gradient : 32;
      this.treeList = [...t.map.entries()].filter(e => e[1] >= 0);
    }

    setDepth(r, depth) {
      r.depth = depth;
      if (r.adjCount !== 1) {
        for (let i = 0; i < r.adjCount; i++) {
          const a = r.adj[i];
          if (a.descendentCount < r.descendentCount) this.setDepth(a, depth + 1);
        }
      }
    }

    propagate(r) {
      let parent = null;
      r.descendentCount = 0;
      r.depth = 0;
      r.level = TRAVERSING;
      for (let i = 0; i < r.adjCount; i++) {
        const a = r.adj[i];
        if (a.level === TRAVERSED) {
          r.descendentCount += a.descendentCount + 1;
          r.depth = Math.max(r.depth, a.depth + 1);
        } else {
          parent = a;
        }
      }
      r.level = TRAVERSED;

      const depthOk = r.depth >= this.minDepth && r.depth <= this.walkDepth;
      if ((r.descendentCount === this.maxTargetCount ||
          (r.descendentCount === YAMA_COUNT && r.colour === WHITE && r.childrenVisited === 3 && r.adjCount === 4)) && depthOk) {
        this.roots.push(r);
      } else if (r.descendentCount >= this.minTargetCount && r.descendentCount <= this.candMax && depthOk) {
        this.roots.push(r);
      } else if (r.descendentCount >= this.minTargetRange && r.descendentCount <= this.candMax && depthOk) {
        r.flags |= FUZZY;
        this.roots.push(r);
      } else if (parent && !(r.flags & (SATURATED | ADJ_ROOT | FREE))) {
        parent.childrenVisited++;
        if (r.descendentCount < this.candMax && r.depth < this.walkDepth) {
          const pf = parent.flags;
          if (!(pf & SATURATED) &&
              ((!(pf & (ADJ_ROOT | FRAGMENTED)) && parent.childrenVisited === parent.adjCount - 1) ||
               ((pf & (ADJ_ROOT | FRAGMENTED)) && parent.childrenVisited === parent.adjCount))) {
            this.propagate(parent);
          }
        }
      }
    }

    sumLeafCenters(s, r) {
      const radius = 0.5 + r.depth;
      const n = radius * radius * Math.PI;
      if (r.adjCount === 1) {
        const x = (r.left + r.right) * 0.5, y = (r.top + r.bottom) * 0.5;
        const leafSize = (r.right - r.left) + (r.bottom - r.top);
        if (leafSize <= LEAF_GATE_SIZE) return;
        if (r.colour === 0) {
          s.bx += x * n; s.by += y * n; s.bc += n;
          s.bNodes++; s.bSize += leafSize;
          if (leafSize < s.minB) s.minB = leafSize;
          if (leafSize > s.maxB) s.maxB = leafSize;
        } else {
          s.wx += x * n; s.wy += y * n; s.wc += n;
          s.wNodes++; s.wSize += leafSize;
          if (leafSize < s.minW) s.minW = leafSize;
          if (leafSize > s.maxW) s.maxW = leafSize;
        }
      } else {
        for (let i = 0; i < r.adjCount; i++) {
          const a = r.adj[i];
          if (a.level === TRAVERSED && a.descendentCount < r.descendentCount) this.sumLeafCenters(s, a);
        }
      }
    }

    leftHeavy(r) {
      let out = String.fromCharCode(48 + r.depth);
      if (r.adjCount !== 1) {
        for (let i = 0; i < r.adjCount; i++) {
          const a = r.adj[i];
          a.depthString = (a.level === TRAVERSED && a.descendentCount < r.descendentCount) ? this.leftHeavy(a) : null;
        }
        const sorted = r.adj.slice(0, r.adjCount).sort(depthStringCmp);
        for (let i = 0; i < sorted.length; i++) {
          r.adj[i] = sorted[i];
          if (sorted[i].depthString) { out += sorted[i].depthString; sorted[i].depthString = null; }
        }
      }
      return out;
    }

    /* ---- mode tolérant -------------------------------------------- */

    // enfants "réels" d'un nœud : on écarte les sous-arbres minuscules (bruit)
    kids(r, gate) {
      const out = [];
      for (let i = 0; i < r.adjCount; i++) {
        const a = r.adj[i];
        if (a.level === TRAVERSED && a.descendentCount < r.descendentCount &&
            (a.right - a.left) + (a.bottom - a.top) >= gate) out.push(a);
      }
      return out;
    }

    tolString(r, depth, gate, s) {
      const kids = this.kids(r, gate);
      if (!kids.length) {   // feuille effective
        const x = (r.left + r.right) * 0.5, y = (r.top + r.bottom) * 0.5;
        const rad = 0.5 + depth, n = rad * rad * Math.PI;
        if (r.colour === 0) { s.bx += x * n; s.by += y * n; s.bc += n; }
        else { s.wx += x * n; s.wy += y * n; s.wc += n; }
        s.nodes++;
        return String.fromCharCode(48 + depth);
      }
      s.nodes++;
      const parts = kids.map(k => this.tolString(k, depth + 1, gate, s));
      parts.sort((a, b) => (a < b ? 1 : a > b ? -1 : 0));
      return String.fromCharCode(48 + depth) + parts.join('');
    }

    nearest(key) {
      let best = -1, bestD = 99, second = 99;
      for (const [str, id] of this.treeList) {
        if (str[0] !== key[0]) continue;
        const d = editDistance(str, key, second + 1);
        if (d < bestD) { second = bestD; bestD = d; best = id; }
        else if (d < second) second = d;
      }
      return { id: best, d: bestD, second };
    }

    decodeTolerant(r) {
      const gate = Math.max(3, 0.03 * ((r.right - r.left) + (r.bottom - r.top)));
      const s = { bx: 0, by: 0, bc: 0, wx: 0, wy: 0, wc: 0, nodes: 0 };
      const body = this.tolString(r, 0, gate, s);
      const allX = (s.bx + s.wx) / (s.bc + s.wc), allY = (s.by + s.wy) / (s.bc + s.wc);
      const blackX = s.bx / s.bc, blackY = s.by / s.bc;
      const f = { id: INVALID_ID, x: allX, y: allY, angle: calculateAngle(allX - blackX, allY - blackY),
                  left: r.left, top: r.top, right: r.right, bottom: r.bottom, approx: 0 };
      if (!(allX >= 0) || !(allY >= 0) || !(s.bc > 0)) return f;
      const key = (r.colour ? 'w' : 'b') + body;
      const exact = this.tree.map.get(key);
      if (exact !== undefined && exact >= 0) { f.id = exact; return f; }
      // arbre proche : au plus 2 modifications, et sans ambiguïté avec un autre symbole
      const len = this.tree.maxNode;
      if (Math.abs(body.length - len) > 3) return f;
      const m = this.nearest(key);
      if (m.id >= 0 && m.d <= 2 && m.second > m.d) { f.id = m.id; f.approx = m.d; }
      return f;
    }

    decode(r) {
      if (this.tolerant) return this.decodeTolerant(r);
      const s = { bx: 0, by: 0, bc: 0, wx: 0, wy: 0, wc: 0, bNodes: 0, wNodes: 0, bSize: 0, wSize: 0,
                  minB: 0xffff, minW: 0xffff, maxB: 0, maxW: 0 };
      this.setDepth(r, 0);
      this.sumLeafCenters(s, r);
      const allX = (s.bx + s.wx) / (s.bc + s.wc);
      const allY = (s.by + s.wy) / (s.bc + s.wc);
      const blackX = s.bx / s.bc, blackY = s.by / s.bc;
      const f = { id: INVALID_ID, x: allX, y: allY, angle: calculateAngle(allX - blackX, allY - blackY),
                  left: r.left, top: r.top, right: r.right, bottom: r.bottom };
      if (!(allX >= 0) || !(allY >= 0)) return f;

      if (r.flags & FUZZY) {
        if (s.wNodes >= this.minLeafs || s.bNodes >= this.minLeafs) f.id = FUZZY_ID;
        return f;
      }
      const bAvg = s.bNodes > 0 ? s.bSize / s.bNodes : 0;
      const wAvg = s.wNodes > 0 ? s.wSize / s.wNodes : 0;
      const extremeB = s.bNodes > 0 && (s.minB < bAvg * 0.5 || s.maxB > bAvg * 2);
      const extremeW = s.wNodes > 0 && (s.minW < wAvg * 0.5 || s.maxW > wAvg * 2);
      if (extremeB || extremeW) {
        if (s.wNodes > this.minLeafs || s.bNodes > this.minLeafs) f.id = FUZZY_ID;
        return f;
      }
      const key = (r.colour ? 'w' : 'b') + this.leftHeavy(r);
      const id = this.tree.map.get(key);
      if (id !== undefined) f.id = id;
      else if (s.wNodes >= this.minLeafs || s.bNodes >= this.minLeafs) f.id = FUZZY_ID;
      return f;
    }

    /* gray : Uint8Array (w*h) en niveaux de gris. Retourne les fiducials identifiés. */
    process(gray) {
      this.thresholder.run(gray, this.bin, this.gradient);
      const seg = this.segmenter;
      seg.step(this.bin);
      this.roots = [];
      for (let i = 0; i < seg.regionCount; i++) {
        const r = seg.regions[i];
        if (r.adjCount === 1 && !(r.flags & (SATURATED | FRAGMENTED | ADJ_ROOT | FREE))) this.propagate(r);
      }
      const result = [];
      for (const r of this.roots) {
        const f = this.decode(r);
        if (f.id >= 0) result.push(f);
      }
      return result;
    }
  }

  global.FidTracker = FidTracker;
  if (typeof module !== 'undefined') module.exports = { FidTracker };
})(typeof window !== 'undefined' ? window : globalThis);
