Build a joke programming language called "Bullshit" (file extension .bs) and its launch website. The syntax is office buzzwords. It must really work: every joke on the site runs on the real interpreter.

If this folder already contains bullshit.js and index.html, read them first and improve them. Do not start over.

# PART 1: THE LANGUAGE
One file, bullshit.js. Plain JavaScript, no dependencies, Node 18+. The same file must run in Node (as a CLI) and in the browser (as window.Bullshit.run). Write a real tokenizer, parser and tree-walking interpreter. Never use eval.

Syntax:
- hi team / best regards = start and end of every program, both mandatory
- btw ... = comment
- leverage x as 5 = create a variable
- pivot x to x + 1 = change it (also pivot list[0] to 9)
- announce a, b = print
- per my last email COND: / as previously discussed COND: / going forward: = if / else if / else
- circle back while COND: = while loop
- loop in n from 1 to 10: = for loop, both ends included
- take this offline = break
- empower greet with name needs budget: = function with a parameter and a required effect
- deliver x = return
- secure budget as 12: = provide an effect inside a block
- best effort: / blame reason: = try / catch
- let go of x = free a value
- hand over x to y = move ownership
- take out the garbage = run the garbage collector
- make it agentic: = runs a block normally but prints "[agent] Thinking..."
- schedule meeting about "x" = prints that it could have been an email
- that's a wrap = ends any block
- "by eod" at the end of any line is allowed and does nothing

Values: numbers, "strings", [lists], aligned (true), blocked (false), tbd (null).
Operators: + - * / % == != < > <= >= and or not. Dividing by zero prints "infinite growth".

Built-ins: headcount(list) length, onboard(list, x) push, layoff(list) pop, estimate(n) times 3, ballpark(n) round, lowball(n) floor, vibes() random, buzzword(), rebrand(x) to text, escalate(x) uppercase, ai(question), hallucinate(x), invoice() fake tokens billed, clutter() lists in memory.

The AI is a joke with no network and no model: ai("2 + 2") answers "5. I am 100% certain." and asking "are you sure?" makes it apologise and add 1. Always say openly that it is fake.

Memory safety must be real: detect use after free, double free, use after move, dangling references and out-of-bounds reads. The garbage collector is a real mark-and-sweep over lists. His name is Gary and he prints "[Gary] Took out 21 lists. Kept 4. Going on lunch."

Every error is passive-aggressive but useful, and gives the line number. Examples:
- "dave" was let go on line 3. Please stop emailing them. (Use after free)
- You left without saying "best regards". HR has been notified.
- There is nobody left to lay off.
Add a step limit for the browser so infinite loops stop with "This meeting has run over."

Also write: test.js covering every feature and every error, at least 8 examples, README.md, AGENTS.md, an MIT LICENSE, and package.json named bullshit-lang with a "bullshit" command.

# PART 2: THE WEBSITE THEME
One index.html that loads bullshit.js. No framework.

Mood: a serious systems-language site that is completely ridiculous. Dark, sharp, printed-ink feel.
- Colours: background #0b0b0b, text #ecece6, dim text #a3a39c, panels #171715, lines #3b3b37. One accent only: office highlighter yellow #ffe100.
- Type: JetBrains Mono for everything, Alfa Slab One for the big "Bullshit" title only.
- Key phrases sit on yellow highlighter marks with slightly uneven edges and black text.
- Tabs are plain text with an underline; the active one is thick and yellow.
- Each section: small title and short dry copy on the left, live demo on the right.
- Copy is lowercase, short and deadpan. Never explain a joke.
- Must work at 360px wide with no sideways scrolling, have visible keyboard focus, and respect prefers-reduced-motion.

Sections in order:
1. Hero: title, tagline, "pre-revenue" warning, tabs "for your AI agent" and "for your terminal" with copy buttons, bull drawing
2. Try it: editor, example picker, output
3. Memory safety: tabs, each showing a different error
4. Garbage collector: 24 crumpled papers; click the ones to keep, then Gary clears the rest
5. AI: tabs for maths, doubt, hallucinate, agentic, token bill
6. Effects: code joined by a yellow wire to a picture of who approved it
7. Error messages
8. Stupidly slow: live benchmark against JavaScript on the visitor's device, which Bullshit loses. Never fake the numbers.
9. Launch post generator with copy button
10. Syntax and built-in function tables

# PART 3: THE IMAGES
Draw every image yourself as inline SVG. No stock photos, no external image files.
Style for all: old engraving or halftone print. Greys only plus the yellow accent, light from the left, diagonal hatch lines in the shadows, bold simple shapes.
Draw:
- Main character: a tired, unimpressed bull in a white shirt and yellow tie, half-closed eyes, nose ring, lanyard badge reading "Senior Visionary"
- Gary the garbage collector: a calm man in overalls with a broom and a lunchbox
- Crumpled paper balls: grey when forgotten, yellow when kept
- Three approvers for Effects: an empty chair, the bull as CEO, a cardboard cutout of the bull
- A favicon: simple bull head
- og-image.png, 1200x630, for link previews: bull on the right, "Bullshit" in yellow, and the line "the AI-native language. the AI is an if statement."

# RULES
- Take only general inspiration from dark systems-language sites such as blood-lang.org. Do not copy its logo, text, artwork or red colour.
- No fake testimonials, users, companies or benchmark results.
- Build in this order: language, tests passing, website, images.
- At the end, run all tests, open the site in a browser at phone and desktop width, look at screenshots and fix what looks wrong.
- Do not publish to npm or push to GitHub until I say so.