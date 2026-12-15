import { afterEach, describe, expect, test } from 'vitest';
import { focusLost, giveFocusBack, topLayer } from './layers';

// A page of `html`, in the order its parts are drawn.
function page(html: string): void {
  document.body.innerHTML = html;
}

function byId(id: string): HTMLElement {
  return document.getElementById(id)!;
}

afterEach(() => {
  document.body.innerHTML = '';
});

describe('topLayer', () => {
  test('is nothing while no modal is up', () => {
    page('<button id="start">Start</button><div role="dialog" aria-modal="false"></div>');
    expect(topLayer()).toBeNull();
  });

  test('is the last modal in the page: the one drawn over the others', () => {
    page(
      '<div id="replay" role="dialog" aria-modal="true"></div>' +
        '<div id="menu" role="dialog" aria-modal="true"></div>' +
        '<div id="note" role="status"></div>',
    );
    expect(topLayer()).toBe(byId('menu'));
  });
});

describe('focusLost', () => {
  test('the focus on the page itself, or on nothing, is lost', () => {
    page('<button id="start">Start</button>');
    byId('start').focus();
    expect(focusLost()).toBe(false);
    byId('start').blur();
    expect(focusLost()).toBe(true);
  });

  test('the focus still in a layer that goes is lost with it; elsewhere it is not', () => {
    page(
      '<button id="start">Start</button>' +
        '<div id="menu" role="dialog" aria-modal="true"><button id="reset">Reset</button></div>',
    );
    byId('reset').focus();
    expect(focusLost(byId('menu'))).toBe(true);
    byId('start').focus();
    expect(focusLost(byId('menu'))).toBe(false);
  });
});

describe('giveFocusBack', () => {
  test('gives the focus back to what had it when it went with the layer', () => {
    page(
      '<button id="start">Start</button>' +
        '<div id="menu" role="dialog" aria-modal="true" tabindex="-1"></div>',
    );
    const before = byId('start');
    byId('menu').focus();
    giveFocusBack(before, byId('menu'));
    expect(before).toHaveFocus();
  });

  test('leaves the focus where it went since', () => {
    page(
      '<button id="start">Start</button><input id="chat" />' +
        '<div id="menu" role="dialog" aria-modal="true" tabindex="-1"></div>',
    );
    byId('chat').focus();
    giveFocusBack(byId('start'), byId('menu'));
    expect(byId('chat')).toHaveFocus();
  });

  test('gives it to nothing that has left the page', () => {
    page('<button id="start">Start</button>');
    const before = byId('start');
    before.remove();
    giveFocusBack(before, null);
    expect(document.body).toHaveFocus();
  });
});

describe('a resting place for the focus', () => {
  test('holds the focus for no one: it counts as lost, and the hand-offs go on', () => {
    const rest = document.createElement('div');
    rest.tabIndex = -1;
    rest.setAttribute('data-focus-rest', '');
    document.body.append(rest);
    rest.focus();
    expect(document.activeElement).toBe(rest);
    expect(focusLost()).toBe(true);
    rest.removeAttribute('data-focus-rest');
    expect(focusLost()).toBe(false);
    rest.remove();
  });
});
