// FrequencyMap.h
// Our own hash map. It stores how many times each byte appears in a file.
//
// Key   = a byte (0 to 255)
// Value = how many times we have seen that byte
//
// Two different bytes can land in the same bucket (a collision), so each
// bucket is a linked list. This is called separate chaining.
#ifndef FREQUENCY_MAP_H
#define FREQUENCY_MAP_H

class FrequencyMap {
public:
    FrequencyMap() {
        for (int i = 0; i < BUCKETS; i++) table[i] = nullptr;
    }

    ~FrequencyMap() {
        for (int i = 0; i < BUCKETS; i++) {
            Node* current = table[i];
            while (current != nullptr) {
                Node* next = current->next;
                delete current;
                current = next;
            }
        }
    }

    // Copying would make two maps delete the same nodes, so we do not allow it.
    FrequencyMap(const FrequencyMap&) = delete;
    FrequencyMap& operator=(const FrequencyMap&) = delete;

    // Add 1 to the count of this byte.
    void increment(unsigned char byte) {
        Node* node = find(byte);
        if (node != nullptr) {
            node->count++;
            return;
        }
        // First time we see this byte: insert a node at the front of the list.
        int index = hash(byte);
        table[index] = new Node{byte, 1, table[index]};
        uniqueBytes++;
    }

    // Count of this byte, or 0 if it never appeared.
    long long get(unsigned char byte) const {
        Node* node = find(byte);
        return node == nullptr ? 0 : node->count;
    }

    // How many different bytes are stored.
    int size() const { return uniqueBytes; }

private:
    struct Node {
        unsigned char byte;
        long long count;
        Node* next;
    };

    static const int BUCKETS = 61;  // a prime number spreads the keys well
    Node* table[BUCKETS];
    int uniqueBytes = 0;

    int hash(unsigned char byte) const { return byte % BUCKETS; }

    Node* find(unsigned char byte) const {
        Node* current = table[hash(byte)];
        while (current != nullptr) {
            if (current->byte == byte) return current;
            current = current->next;
        }
        return nullptr;
    }
};

#endif
