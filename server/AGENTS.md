These are the instructions you will adhere to when working on this project

1. Avoid complexity so long as it does not result in a drop in performance of the system, keep things as simple as they can possibly be, if something can be done in a neat simple way, there is no need whipping out a whole new design pattern for it, follow the simple way rather.

2. Avoid fancy and complicate SQLAlchemy or SQLModel commands, there is no need to use trickish, or obscure orm commands, if it can be done in a clearer manner, maybe by composing two or more regular functions to achieve the results, please do this, instead of writing blocks and blocks of obscure and hard to interprete orm function calls and code.

3. Avoid long test cases, avoid writing long redundant unimportant test cases in the test folders, where you will have a single test file containing over a thousand lines of code, only do this if it is necessary, other than that, make use of regular test cases, and boundary conditions where the system is most likely to fail, rather than spaming the system with test cases that may not likely be relevant. 

4. Avoid complicated logic especially when writing configurations and routes, multiple conditions in the saame if statements, abscure regex patterns, make things as simple as possible, even though you have to break them down into smaller chunks. 