# FileSik

**Less size. Same data.**

FileSik is our Data Structures and Algorithms semester project: a lossless file
compressor in C++, based on Huffman coding. We write the core data structures
ourselves and use no compression library.

## Progress

- [x] Phase 1: Read a file and count its bytes (hash map)
- [ ] Phase 2: Min heap
- [ ] Phase 3: Huffman tree
- [ ] Phase 4: Code generation
- [ ] Phase 5: Compression
- [ ] Phase 6: Decompression
- [ ] Phase 7: Testing and statistics
- [ ] Phase 8: Web interface (started: shows the byte counts from Phase 1)

## Build and run

You need a C++ compiler (g++). In the VS Code terminal on Windows:

```
g++ -std=c++17 src/main.cpp -o filesik.exe
.\filesik.exe README.md
```

The program prints how many times each byte appears in the file.

## Web page

The page runs our C++ code inside the browser. `src/web.cpp` is compiled to
WebAssembly, and the result is saved in the repo as `web/filesik.wasm`. No file
is uploaded anywhere.

To open the page on your own computer:

```
python server.py
```

It opens at http://localhost:8000. Press Ctrl+C in the terminal to stop it.

Online, Vercel publishes the `web` folder. The settings are in `vercel.json`.

After you change `src/web.cpp` or `src/FrequencyMap.h`, build the WebAssembly
file again and commit it. This needs [Emscripten](https://emscripten.org):

```
em++ -std=c++17 -O2 --no-entry -s STANDALONE_WASM src/web.cpp -o web/filesik.wasm
```

## Files

- `src/FrequencyMap.h`: our hash map, which stores a count for each byte
- `src/main.cpp`: reads the file and prints the counts
- `src/web.cpp`: the same counting, for the web page
- `server.py`: opens the web page on your own computer
- `web/index.html`, `web/style.css`, `web/app.js`: the page
- `web/filesik.wasm`: `src/web.cpp`, compiled for the browser
- `web/fonts/`: the Inter font and its license
