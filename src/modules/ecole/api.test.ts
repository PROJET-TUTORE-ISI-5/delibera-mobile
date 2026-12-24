import { decoderLogo } from "./api";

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
    ).toEqual({ type: "svg", xml: svg });
  });
});
