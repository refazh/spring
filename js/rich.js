/* Sprig rich text helpers. All HTML that reaches the DOM passes through here. */
(function (global) {
  const blockTags = new Set(['DIV', 'P']);
  // Raw-text and embedded elements are discarded whole so their contents never surface as text.
  const dropTags = new Set(['SCRIPT', 'STYLE', 'IFRAME', 'OBJECT', 'EMBED', 'NOSCRIPT', 'TEMPLATE', 'TEXTAREA', 'SELECT', 'OPTION', 'TITLE', 'LINK', 'META', 'BASE']);

  function hasContent(node) {
    return node.childNodes.length > 0;
  }

  function endsWithBreak(node) {
    return node.lastChild && node.lastChild.nodeName === 'BR';
  }

  function appendBreakIfNeeded(dst) {
    if (hasContent(dst) && !endsWithBreak(dst)) dst.append(document.createElement('br'));
  }

  function styleFlags(el) {
    const st = el.style || {};
    const weight = String(st.fontWeight || '');
    const decoration = String(st.textDecorationLine || st.textDecoration || '');
    return {
      bold: weight === 'bold' || weight === 'bolder' || Number(weight) >= 600,
      italic: st.fontStyle === 'italic' || st.fontStyle === 'oblique',
      underline: /underline/.test(decoration)
    };
  }

  function inlineWrap(flags, fill) {
    let root = null;
    let tip = null;
    for (const name of [flags.bold && 'b', flags.italic && 'i', flags.underline && 'u'].filter(Boolean)) {
      const el = document.createElement(name);
      if (!root) root = el;
      else tip.append(el);
      tip = el;
    }
    if (!root) {
      const frag = document.createDocumentFragment();
      fill(frag);
      return frag;
    }
    fill(tip);
    return root;
  }

  function unwrapEmpty(root) {
    for (const el of Array.from(root.querySelectorAll('b,i,u,strong,em'))) {
      if (!el.textContent && !el.querySelector('br')) el.remove();
    }
  }

  function trimBreaks(root) {
    while (root.firstChild && root.firstChild.nodeName === 'BR') root.firstChild.remove();
    while (root.lastChild && root.lastChild.nodeName === 'BR') root.lastChild.remove();
  }

  /* Inline, topic-safe rich text: only b, i, u and br survive. */
  function cleanTopicHTML(html) {
    const tpl = document.createElement('template');
    tpl.innerHTML = typeof html === 'string' ? html : '';
    const out = document.createElement('div');

    function walk(src, dst) {
      for (const child of Array.from(src.childNodes)) {
        if (child.nodeType === 3) {
          if (child.data) dst.append(child.data);
          continue;
        }
        if (child.nodeType !== 1 || child.namespaceURI !== 'http://www.w3.org/1999/xhtml') continue;
        const tag = child.tagName;
        if (dropTags.has(tag)) continue;
        if (tag === 'BR') {
          dst.append(document.createElement('br'));
        } else if (tag === 'B' || tag === 'STRONG' || tag === 'I' || tag === 'EM' || tag === 'U') {
          const name = tag === 'B' || tag === 'STRONG' ? 'b' : tag === 'U' ? 'u' : 'i';
          const el = document.createElement(name);
          walk(child, el);
          if (el.textContent) dst.append(el);
        } else if (tag === 'SPAN') {
          const flags = styleFlags(child);
          const node = inlineWrap(flags, (target) => walk(child, target));
          if (node.textContent || (node.querySelector && node.querySelector('br'))) dst.append(node);
        } else if (blockTags.has(tag)) {
          appendBreakIfNeeded(dst);
          walk(child, dst);
        } else {
          walk(child, dst);
        }
      }
    }

    walk(tpl.content, out);
    trimBreaks(out);
    unwrapEmpty(out);
    return out.innerHTML;
  }

  /* Notes keep lists, paragraphs and safe http(s) links. */
  function cleanNote(html) {
    const tpl = document.createElement('template');
    tpl.innerHTML = typeof html === 'string' ? html : '';
    const out = document.createElement('div');
    const rename = { STRONG: 'b', EM: 'i' };

    function walk(src, dst) {
      for (const child of Array.from(src.childNodes)) {
        if (child.nodeType === 3) {
          dst.append(child.data);
          continue;
        }
        if (child.nodeType !== 1 || child.namespaceURI !== 'http://www.w3.org/1999/xhtml') continue;
        const tag = child.tagName;
        if (dropTags.has(tag)) continue;
        if (tag === 'B' || tag === 'STRONG' || tag === 'I' || tag === 'EM' || tag === 'U') {
          const el = document.createElement(rename[tag] || tag.toLowerCase());
          walk(child, el);
          dst.append(el);
        } else if (tag === 'BR') {
          dst.append(document.createElement('br'));
        } else if (blockTags.has(tag)) {
          const el = document.createElement(tag.toLowerCase());
          walk(child, el);
          dst.append(el);
        } else if (tag === 'UL' || tag === 'OL' || tag === 'LI') {
          const el = document.createElement(tag.toLowerCase());
          walk(child, el);
          dst.append(el);
        } else if (tag === 'A') {
          const href = (child.getAttribute('href') || '').trim();
          if (!/^https?:\/\//i.test(href)) {
            walk(child, dst);
            continue;
          }
          const el = document.createElement('a');
          el.setAttribute('href', href);
          el.setAttribute('target', '_blank');
          el.setAttribute('rel', 'noopener noreferrer');
          walk(child, el);
          dst.append(el);
        } else if (tag === 'SPAN') {
          const flags = styleFlags(child);
          const node = inlineWrap(flags, (target) => walk(child, target));
          dst.append(node);
        } else {
          walk(child, dst);
        }
      }
    }

    walk(tpl.content, out);
    unwrapEmpty(out);
    return out.innerHTML;
  }

  function escapeHTML(text) {
    return String(text == null ? '' : text)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  /* Safe HTML for a topic: sanitized rich HTML when present, escaped plain text otherwise. */
  function topicHTML(d) {
    if (d && typeof d.rt === 'string' && d.rt.trim()) {
      const clean = cleanTopicHTML(d.rt);
      if (clean) return clean;
    }
    return escapeHTML(d && d.t != null ? d.t : '').replace(/\n/g, '<br>');
  }

  function topicHTMLToText(html) {
    const clean = cleanTopicHTML(html);
    const root = document.createElement('div');
    root.innerHTML = clean;
    let text = '';
    (function read(node) {
      for (const child of node.childNodes) {
        if (child.nodeType === 3) text += child.data.replace(/\u00a0/g, ' ');
        else if (child.nodeName === 'BR') text += '\n';
        else read(child);
      }
    })(root);
    return text
      .split('\n')
      .map((line) => line.replace(/[ \t]+$/g, ''))
      .join('\n')
      .replace(/^\n+|\n+$/g, '');
  }

  function hasTopicFormatting(clean) {
    return /<(b|i|u)(\s|>)/i.test(clean || '');
  }

  global.cleanTopicHTML = cleanTopicHTML;
  global.cleanNote = cleanNote;
  global.escapeHTML = escapeHTML;
  global.topicHTML = topicHTML;
  global.topicHTMLToText = topicHTMLToText;
  global.hasTopicFormatting = hasTopicFormatting;
})(window);
