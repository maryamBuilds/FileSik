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
- [ ] Phase 8: Simple web interface

## Build and run

You need a C++ compiler (g++). In the VS Code terminal on Windows:

```
g++ -std=c++17 src/main.cpp -o filesik.exe
.\filesik.exe README.md
```

The program prints how many times each byte appears in the file.

## Files

- `src/FrequencyMap.h`: our hash map, which stores a count for each byte
- `src/main.cpp`: reads the file and prints the counts
