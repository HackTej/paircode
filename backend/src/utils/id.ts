import crypto from "crypto";

// Small dependency-free stand-in for nanoid's customAlphabet: returns a
// function that generates random strings of `size` characters drawn from
// `alphabet`, using crypto.randomBytes for unbiased randomness.
export function customAlphabet(alphabet: string, size: number): () => string {
  return () => {
    const bytes = crypto.randomBytes(size);
    let out = "";
    for (let i = 0; i < size; i++) {
      out += alphabet[bytes[i] % alphabet.length];
    }
    return out;
  };
}
