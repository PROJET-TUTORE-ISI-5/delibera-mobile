import { decoderLogo } from "./api";
import { proportionSvg, tailleLogo } from "./proportion-logo";

/** PNG minimal : signature et en-tête IHDR (largeur, hauteur). */
function png(largeur: number, hauteur: number): Uint8Array {
  const octets = new Uint8Array(24);
  octets.set([
    0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13, 73, 72, 68, 82,
  ]);
  const vue = new DataView(octets.buffer);
  vue.setUint32(16, largeur);
  vue.setUint32(20, hauteur);
  return octets;
}

describe("decoderLogo", () => {
  it("reconnaît un PNG à sa signature et en fait une adresse data", () => {
    const png = new Uint8Array([
      0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
    ]);
    expect(decoderLogo(png.buffer)).toEqual({
      type: "png",
      uri: "data:image/png;base64,iVBORw0KGgo=",
    });
  });

  it("lit tout autre contenu comme un SVG", () => {
    const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"/>';
    expect(
      decoderLogo(new TextEncoder().encode(svg).buffer as ArrayBuffer),
    ).toEqual({ type: "svg", xml: svg, proportion: 1 });
  });

  it("donne la proportion d'un logo non carré (décision 0052)", () => {
    expect(decoderLogo(png(512, 128).buffer as ArrayBuffer).proportion).toBe(4);
    expect(proportionSvg('<svg viewBox="0 0 300 100"/>')).toBe(3);
    expect(proportionSvg('<svg width="120px" height="40"/>')).toBe(3);
    expect(proportionSvg("<svg/>")).toBeUndefined();
    expect(proportionSvg('<svg viewBox="0 0 0 10"/>')).toBeUndefined();
  });
});

describe("tailleLogo", () => {
  it("garde la hauteur et élargit selon la proportion, trois fois la hauteur au plus", () => {
    expect(tailleLogo(32, undefined)).toEqual({ width: 32, height: 32 });
    expect(tailleLogo(32, 2)).toEqual({ width: 64, height: 32 });
    expect(tailleLogo(32, 0.5)).toEqual({ width: 16, height: 32 });
    expect(tailleLogo(32, 6)).toEqual({ width: 96, height: 16 });
  });
});
