---
title: "Generating Pseudorandom Numbers in C and C++"
date: "2024-12-14 16:02:35"
tags:
  - c
  - c++
---

# Introduction

Test programs often need random-looking values. A conventional program cannot produce true randomness by itself; randomness is also a foundational topic in cryptography. This note covers everyday pseudorandom number generation in C and C++.

# Pseudorandom numbers in C

See the [`rand(3)` manual](https://linux.die.net/man/3/rand) and the linked [range-generation guide](https://www.geeksforgeeks.org/generating-random-number-range-c/) for more detail.

## rand()

This example generates values in `[min, max)` by taking the remainder of `rand()`. `srand(time(NULL))` seeds the generator so successive program runs usually produce different sequences:

```c
#include <stdio.h>
#include <stdlib.h>
#include <time.h>

void random_generator(int min, int max, int *result, int size) {
  srand((unsigned)time(NULL));
  for (int i = 0; i < size; i++) {
    result[i] = rand() % (max - min) + min;
  }
}

int main(void) {
  int values[50];
  random_generator(100, 200, values, 50);
  printf("RAND_MAX: %d\n", RAND_MAX);
  for (int i = 0; i < 50; i++) printf("%d ", values[i]);
  putchar('\n');
}
```

I generally avoid `rand()` in reusable or concurrent code. Its state is hidden and updated on each call, which makes the interface awkward when separate callers need independent sequences. Also, `rand() % range` can introduce modulo bias unless the source range is a multiple of the requested range. `rand()` returns values from zero through `RAND_MAX`; on the machine used for these notes, `RAND_MAX` was `2147483647`.

## rand_r()

`rand_r()` takes a seed pointer, making the state explicit and allowing callers to keep separate state:

```c
#include <stdlib.h>
#include <time.h>

void random_generator(int min, int max, int *result, int size) {
  unsigned int seed = (unsigned int)time(NULL);
  for (int i = 0; i < size; i++) {
    result[i] = rand_r(&seed) % (max - min) + min;
  }
}
```

This is useful for illustrating reentrant state, but `rand_r()` has a small state space and is not suitable for cryptographic use. Use a cryptographic random source when security depends on unpredictability.

# Pseudorandom numbers in C++

References: [cppreference: Random number generation](https://zh.cppreference.com/w/cpp/numeric/random) and [How to generate a random number in C++?](https://stackoverflow.com/questions/13445688/how-to-generate-a-random-number-in-c).

The standard library separates an engine, which produces pseudorandom bits, from a distribution, which maps them to the desired range or probability distribution. `std::random_device` is commonly used to seed an engine such as `std::mt19937`; `std::uniform_int_distribution` then produces uniformly distributed integers in its inclusive bounds:

```cpp
#include <iostream>
#include <random>
#include <vector>

template <typename T>
void random_generator(T min, T max, std::vector<T>& result) {
  std::random_device rd;
  std::mt19937 engine(rd());
  std::uniform_int_distribution<T> distribution(min, max);
  for (T& value : result) value = distribution(engine);
}

int main() {
  std::vector<int> values(50);
  random_generator(0, 100, values);
  for (int value : values) std::cout << value << ' ';
  std::cout << '\n';
}
```

The distribution and engine are separate objects by design. Reuse an engine instead of reconstructing it for every value. The bounds for `uniform_int_distribution` are inclusive, unlike the `[min, max)` convention used in the C examples.

This content is licensed under a [Creative Commons Attribution 4.0 International license](https://creativecommons.org/licenses/by/4.0/).
