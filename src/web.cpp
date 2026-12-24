// web.cpp
// The same counting as main.cpp, but for the web page. It is compiled to
// WebAssembly (web/filesik.wasm), so our C++ runs inside the browser.
//
// The browser cannot give C++ a file path. The page copies the file into
// `buffer` one piece at a time and calls filesik_count for each piece.
//
// Build (needs Emscripten, see README.md):
//   em++ -std=c++17 -O2 --no-entry -s STANDALONE_WASM src/web.cpp -o web/filesik.wasm
#include <emscripten/emscripten.h>

#include "FrequencyMap.h"

static const int BUFFER_SIZE = 64 * 1024;
static unsigned char buffer[BUFFER_SIZE];
static FrequencyMap* frequencies = nullptr;

// extern "C" keeps the function names simple, so JavaScript can find them.
extern "C" {

// Forget the last file and start a new one.
EMSCRIPTEN_KEEPALIVE void filesik_start() {
    delete frequencies;
    frequencies = new FrequencyMap();
}

// Where the page must put the next piece of the file, and how big it can be.
EMSCRIPTEN_KEEPALIVE unsigned char* filesik_buffer() { return buffer; }
EMSCRIPTEN_KEEPALIVE int filesik_buffer_size() { return BUFFER_SIZE; }

// Count the first `length` bytes of the buffer.
EMSCRIPTEN_KEEPALIVE void filesik_count(int length) {
    for (int i = 0; i < length; i++) {
        frequencies->increment(buffer[i]);
    }
}

// How many times this byte appeared. A double, because JavaScript numbers are
// doubles; it is exact for any file size we can meet.
EMSCRIPTEN_KEEPALIVE double filesik_get(int byte) {
    return static_cast<double>(frequencies->get(static_cast<unsigned char>(byte)));
}

}
