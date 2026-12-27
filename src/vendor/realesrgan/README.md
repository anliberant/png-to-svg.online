`anime-x4.bin` holds the weights of `RealESRGAN_x4plus_anime_6B` from
[Real-ESRGAN](https://github.com/xinntao/Real-ESRGAN) (BSD-3-Clause, see
`public/licenses.txt`), rounded to 8 bits per weight.

For each convolution, in the order of `src/scripts/sharpen.worker.ts`: a float32
scale per output channel, the float32 biases, then the int8 weights as height,
width, input, output, padded to 4 bytes. All numbers are little-endian.
