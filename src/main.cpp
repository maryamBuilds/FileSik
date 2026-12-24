// main.cpp
// Phase 1: read a file and count how many times each byte appears.
#include <fstream>
#include <iostream>
#include <string>

#include "FrequencyMap.h"

// A readable name for a byte, because some bytes (like newline) are invisible.
std::string byteName(int byte) {
    if (byte == ' ') return "space";
    if (byte == '\n') return "newline";
    if (byte == '\r') return "return";
    if (byte == '\t') return "tab";
    if (byte > 32 && byte < 127) return std::string(1, static_cast<char>(byte));
    return "-";
}

int main(int argc, char* argv[]) {
    if (argc != 2) {
        std::cerr << "Usage: filesik <file>\n";
        return 1;
    }

    // Binary mode gives us the exact bytes. In text mode, Windows changes
    // line endings, and our restored file would not match the original.
    std::ifstream file(argv[1], std::ios::binary);
    if (!file) {
        std::cerr << "Error: could not open " << argv[1] << "\n";
        return 1;
    }

    FrequencyMap frequencies;
    long long totalBytes = 0;
    char c;
    while (file.get(c)) {
        frequencies.increment(static_cast<unsigned char>(c));
        totalBytes++;
    }
    if (file.bad() || !file.eof()) {
        std::cerr << "Error: could not read " << argv[1] << "\n";
        return 1;
    }

    std::cout << "File: " << argv[1] << "\n";
    std::cout << "Total bytes: " << totalBytes << "\n";
    std::cout << "Different bytes: " << frequencies.size() << "\n\n";

    std::cout << "Byte\tChar\tCount\n";
    for (int byte = 0; byte < 256; byte++) {
        long long count = frequencies.get(static_cast<unsigned char>(byte));
        if (count > 0) {
            std::cout << byte << "\t" << byteName(byte) << "\t" << count << "\n";
        }
    }
    return 0;
}
