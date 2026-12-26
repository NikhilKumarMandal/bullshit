---
name: bullshit-lang
description: Write, run, test and debug programs in Bullshit, the joke programming language made of office buzzwords (.bs files). Use when the user mentions Bullshit, bullshit-lang, a .bs file, or its commands.
---

# Writing Bullshit

Bullshit is a small, real, interpreted language with office-buzzword syntax. Use only the syntax below. Do not invent keywords: anything unknown is an error.

## Set up

Source: https://github.com/NikhilKumarMandal/bullshit

Check for it with `bullshit version`. If it is missing, ask the user before installing. It needs Node.js 18 or newer.

macOS, Linux or WSL:

```sh
curl -fsSLO https://github.com/NikhilKumarMandal/bullshit/raw/HEAD/install.sh && sh install.sh
export PATH="$HOME/.bullshit/bin:$PATH"
bullshit new hello && cd hello && bullshit test && bullshit run
```

Any system, Windows included:

```sh
npm install -g github:NikhilKumarMandal/bullshit
```

| Command | Does |
| --- | --- |
| `bullshit new hello` | Creates `hello/main.bs` and `hello/tests/maths.bs` |
| `bullshit run` | Runs `main.bs`, or the file you name |
| `bullshit test` | Runs every `.bs` file in `tests/` |

## Rules that catch people out

1. The first line is `hi team` and the last is `best regards`. Only comments and blank lines may come before or after.
2. One statement per line. Every block ends with `that's a wrap`. An if / else chain gets one `that's a wrap`, at the very end.
3. Comments start with `btw` and need their own line.
4. `leverage` creates a variable. `pivot` changes one that exists.
5. Only double quotes make strings. `\n`, `\t` and `\"` work inside them.
6. Lists and strings count from 0. `loop in` includes both ends, so loop over a list from `0` to `headcount(list) - 1`.
7. Calls always need brackets: `greet()`. A line may be a bare call.
8. Blocks do not make a new scope. Functions do, and they can read and `pivot` outer variables.
9. The colon at the end of a line is optional. So is `by eod`, which does nothing.
10. There are no dictionaries, imports, user input, files or network.

## Syntax

| Bullshit | Meaning |
| --- | --- |
| `leverage x as 5` | Create a variable |
| `pivot x to x + 1` | Change it. Also `pivot list[0] to 9` |
| `announce a, b` | Print, separated by spaces |
| `per my last email x > 5:` | If |
| `as previously discussed x > 3:` | Else if |
| `going forward:` | Else |
| `circle back while x < 10:` | While |
| `loop in n from 1 to 10:` | For, counting up by 1 |
| `take this offline` | Break. There is no continue |
| `empower add with a, b:` | Define a function |
| `empower ship with x needs budget:` | Function that requires an effect |
| `secure budget as 12:` | Provide that effect inside the block |
| `deliver x` | Return |
| `best effort:` then `blame reason:` | Try / catch. `reason` holds the message |
| `let go of x` | Free a value |
| `hand over x to y` | Move it. `x` stops working |
| `take out the garbage` | Run the garbage collector, Gary. Prints a line |
| `align on x == 5` | Assert |
| `make it agentic:` | Runs the block normally and prints two `[agent]` lines |
| `schedule meeting about "x"` | Prints that it could have been an email |

Values: numbers, `"strings"`, `[lists]`, `aligned` (true), `blocked` (false), `tbd` (null). False values are `blocked`, `tbd`, `0` and `""`.

Operators: `+ - * / % == != < > <= >= and or not`. `+` joins text to anything, and joins two lists. `==` on lists compares identity, not contents. Dividing by zero gives `infinite growth`.

## Built-in functions

| Function | Does |
| --- | --- |
| `headcount(x)` | Length of a list or string |
| `onboard(list, x)` | Add to the end |
| `layoff(list)` | Remove and return the last item |
| `ballpark(n)`, `lowball(n)` | Round, round down |
| `estimate(n)` | Multiply by 3 |
| `vibes()` | Random number from 0 up to 1 |
| `rebrand(x)` | Turn into text |
| `escalate(x)` | Uppercase plus `!!!` |
| `buzzword()` | Random buzzword phrase |
| `ai(question)` | Joke answer, wrong on purpose. Never use it for a real result |
| `hallucinate(x)` | Makes a value wrong |
| `invoice()` | Fake tokens billed by `ai` |
| `clutter()` | Number of lists in memory |

## Examples

Functions, loops and conditions:

```bs
hi team

empower biggest with list:
  leverage best as list[0]
  loop in i from 0 to headcount(list) - 1:
    per my last email list[i] > best:
      pivot best to list[i]
    that's a wrap
  that's a wrap
  deliver best
that's a wrap

btw a random whole number from 1 to 6
leverage dice as lowball(vibes() * 6) + 1

align on biggest([3, 9, 4]) == 9
announce "Biggest deal:", biggest([3, 9, 4])

best regards
```

Effects, errors and ownership:

```bs
hi team

empower launch with thing needs approval:
  deliver thing + " approved by " + approval
that's a wrap

secure approval as "the CEO":
  announce launch("AI toaster")
that's a wrap

best effort:
  announce launch("AI toaster 2")
blame reason:
  announce "The intern did it:", reason
that's a wrap

leverage desk as ["stapler", "plant"]
hand over desk to priya
announce "Priya has", priya

best regards
```

## Check your work

Always run the program before saying it works. Errors read `Per line 4 of main.bs: ...`, and the line number is right even when the tone is not.

| Error says | Fix |
| --- | --- |
| Good morning to you too | Add `hi team` at the top |
| HR has been notified | Add `best regards` at the end |
| This block never ends | Add `that's a wrap` |
| Not on the invite | The variable does not exist here |
| You can't pivot | Use `leverage` first |
| Nobody has been empowered | That function does not exist |
| Nobody has secured | Call it inside a `secure` block |
| Was let go, ghost employee | The value was freed. Stop using it, or free it later |
| Was handed over | Use the new name |
| Hiring freeze | List position is out of range |
| Don't have the bandwidth | That is not a statement in this language |

## Style

Indent blocks by two spaces. Name things like an office would: `budget`, `team`, `deadline`. Keep the jokes about corporate life, not about real people.