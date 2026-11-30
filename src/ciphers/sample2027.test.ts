import { describe, expect, it } from 'vitest';
import { baconDecodeGroup } from './baconian';
import { checkCryptarithm, parseEquation, solveCryptarithm } from './cryptarithm';
import { porta } from './porta';
import { atbash, caesarDecode, caesarEncode } from './simple';

// Checked against the official "Codebusters Sample Questions 2027" (Bay Area ESO) and its answer key.
describe('official 2027 sample questions', () => {
  it('Baconian → SMILE', () => {
    expect('BAAAB ABABB ABAAA ABABA AABAA'.split(' ').map(baconDecodeGroup).join('')).toBe('SMILE');
  });
  it('Atbash → TO INFINITY AND BEYOND!', () => {
    expect(atbash('GL RMURMRGB ZMW YVBLMW!')).toBe('TO INFINITY AND BEYOND!');
  });
  it('Caesar shift 5: the sample has a typo (EIGHTY encodes to JNLMYD, sample prints Jnlmye)', () => {
    expect(caesarEncode('EIGHTY PERCENT OF SUCCESS IS SHOWING UP.', 5)).toBe('JNLMYD UJWHJSY TK XZHHJXX NX XMTBNSL ZU.');
    expect(caesarDecode('Jnlmye', 5)).toBe('EIGHTZ'); // the sample's version
  });
  it('Cryptarithm FLY + FLY = BUZ: key answer accepted, but the puzzle has many valid answers', () => {
    const eq = parseEquation('FLY + FLY = BUZ')!;
    expect(checkCryptarithm(eq, { F: 4, L: 8, Y: 6, B: 9, U: 7, Z: 2 })).toBe(true); // 486 + 486 = 972
    expect(solveCryptarithm(eq, {}, 50).length).toBeGreaterThan(1); // so we accept ANY correct answer
  });
  it('Porta: the sample ciphertext is not a valid Porta encryption', () => {
    // Porta always swaps halves (A–M ↔ N–Z). The sample maps plain T → S and E → L (same half),
    // and its ciphertext is 73 letters for a 78-letter message.
    const plain = 'THESECRETTHATISHIDDENINSIDEAPORTACIPHERCANBEDIFFICULTTODISCOVERWITHOUTPATIENCE';
    const sample = 'STVDLSVQXBTHKXBQJNDSSVDLGFVDYVTSKQXRSLSDSRDLNNDQKSMDDLMMSMDXRVSVTVNSMDJNX';
    const half = (c: string) => c < 'N';
    expect(half(plain[0]) === half(sample[0])).toBe(true); // impossible in Porta
    expect(sample.length).not.toBe(plain.length);
    expect(porta(porta(plain, 'GALAXY'), 'GALAXY')).toBe(plain); // ours is a correct, reciprocal Porta
  });
});
