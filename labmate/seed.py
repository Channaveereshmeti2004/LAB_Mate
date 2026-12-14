"""Idempotent seed data for LabMate.

Creates a sample Data Structures and Algorithms (DSA) Lab subject with
12 experiment entries (10 published placeholder program slots with editable
starter code & line-by-line explanations, plus 2 Coming Soon slots).
Faculty can edit, replace, or delete any seeded subject or program from the
admin dashboard, and dynamically create any number of additional subjects.
"""

import os
from models import (
    DEFAULT_DEPARTMENTS,
    Department,
    Notification,
    Program,
    ProgramExplanation,
    Subject,
    User,
    db,
)

SAMPLE_DSA_EXPERIMENTS = [
    {
        "experiment_number": 1,
        "title": "Array Operations — Insert, Delete & Linear Search [Sample Slot]",
        "aim": "To implement fundamental 1D array operations (insertion, deletion, traversal, and linear search) in C.",
        "problem_statement": "Sample placeholder experiment: Write a menu-driven C program to create an integer array, insert an element at a given position, delete an element from a given position, and search for a key element.",
        "algorithm": "\n".join([
            "Start and read initial array size n and n elements.",
            "For insertion at index pos, shift elements from index n-1 down to pos one slot right.",
            "Place the new value at arr[pos] and increment n.",
            "For deletion at index pos, shift elements from pos+1 up to n-1 one slot left and decrement n.",
            "For linear search, iterate i from 0 to n-1 and compare arr[i] with key.",
            "Display results and terminate."
        ]),
        "programming_language": "C",
        "source_code": "\n".join([
            "#include <stdio.h>",
            "",
            "int linearSearch(const int arr[], int n, int key) {",
            "    for (int i = 0; i < n; i++) {",
            "        if (arr[i] == key) return i;",
            "    }",
            "    return -1;",
            "}",
            "",
            "int main(void) {",
            "    int arr[20] = {10, 20, 30, 40, 50};",
            "    int n = 5, pos = 2, val = 25;",
            "    for (int i = n; i > pos; i--) arr[i] = arr[i - 1];",
            "    arr[pos] = val;",
            "    n++;",
            "    printf(\"Array after insertion: \");",
            "    for (int i = 0; i < n; i++) printf(\"%d \", arr[i]);",
            "    printf(\"\\nIndex of 30: %d\\n\", linearSearch(arr, n, 30));",
            "    return 0;",
            "}"
        ]),
        "expected_output": "Array after insertion: 10 20 25 30 40 50\nIndex of 30: 3",
        "time_complexity": "O(n)",
        "space_complexity": "O(1)",
        "complexity_explanation": "Insertion, deletion, and linear search scan or shift up to n elements in the worst case using constant auxiliary memory.",
        "additional_notes": "Placeholder sample program provided for initial setup. Replace with your department's exact lab syllabus code via Faculty Dashboard -> Manage Programs.",
        "status": "Published",
        "explanations": [
            (1, 1, "Includes the standard input/output header so printf() can display formatted console output."),
            (3, 8, "Defines linearSearch(), scanning sequentially through the array and returning the matching index or -1 if absent."),
            (10, 12, "Entry point main(). Initializes a 5-element array inside a buffer of size 20 along with insertion position and value."),
            (13, 15, "Shifts elements right starting from the end to open index 2, inserts 25, and increments the logical length n."),
            (16, 19, "Prints the updated array, invokes linearSearch() for key 30, and returns 0 indicating successful execution.")
        ],
    },
    {
        "experiment_number": 2,
        "title": "Stack Implementation Using Arrays [Sample Slot]",
        "aim": "To implement a LIFO Stack abstract data type supporting push, pop, peek, and overflow/underflow checks.",
        "problem_statement": "Sample placeholder experiment: Implement a fixed-capacity integer stack using an array and demonstrate push, peek, and pop operations.",
        "algorithm": "\n".join([
            "Initialize top = -1 and MAX = 5.",
            "Push(x): If top == MAX - 1 report Stack Overflow; else increment top and store stack[top] = x.",
            "Pop(): If top == -1 report Stack Underflow; else return stack[top] and decrement top.",
            "Peek(): Return stack[top] when stack is non-empty."
        ]),
        "programming_language": "C",
        "source_code": "\n".join([
            "#include <stdio.h>",
            "#define MAX 5",
            "",
            "int stack[MAX], top = -1;",
            "",
            "void push(int x) {",
            "    if (top == MAX - 1) { printf(\"Stack Overflow\\n\"); return; }",
            "    stack[++top] = x;",
            "}",
            "",
            "int pop(void) {",
            "    if (top == -1) { printf(\"Stack Underflow\\n\"); return -1; }",
            "    return stack[top--];",
            "}",
            "",
            "int main(void) {",
            "    push(15); push(30); push(45);",
            "    printf(\"Popped: %d\\n\", pop());",
            "    printf(\"Top element: %d\\n\", stack[top]);",
            "    return 0;",
            "}"
        ]),
        "expected_output": "Popped: 45\nTop element: 30",
        "time_complexity": "O(1) per operation",
        "space_complexity": "O(MAX)",
        "complexity_explanation": "Push, pop, and peek access the array directly via the top index in constant time.",
        "additional_notes": "Placeholder sample program. Faculty can customize capacity, add menu prompts, or attach reference PDF notes.",
        "status": "Published",
        "explanations": [
            (1, 2, "Includes stdio.h and defines the compile-time stack capacity constant MAX = 5."),
            (4, 4, "Declares the backing array and sets top = -1 to represent an initially empty stack."),
            (6, 9, "push() checks for overflow, pre-increments top, and writes the new value at the top slot."),
            (11, 14, "pop() verifies the stack is not empty, returns the current top element, and post-decrements top."),
            (16, 21, "Demonstrates LIFO behavior by pushing 15, 30, 45, popping 45, and inspecting the new top (30).")
        ],
    },
    {
        "experiment_number": 3,
        "title": "Infix to Postfix Expression Conversion [Sample Slot]",
        "aim": "To convert an arithmetic infix expression into Reverse Polish (Postfix) notation using a character stack.",
        "problem_statement": "Sample placeholder experiment: Given a valid infix expression with operators +, -, *, / and parentheses, output the equivalent postfix expression.",
        "algorithm": "\n".join([
            "Scan the infix expression from left to right.",
            "Append operands directly to the postfix output.",
            "Push '(' onto the operator stack; on ')', pop until '(' is discarded.",
            "For an operator, pop higher-or-equal precedence operators before pushing it.",
            "Pop any remaining operators from the stack to finish."
        ]),
        "programming_language": "Python",
        "source_code": "\n".join([
            "def precedence(op: str) -> int:",
            "    return {'+': 1, '-': 1, '*': 2, '/': 2}.get(op, 0)",
            "",
            "def infix_to_postfix(expr: str) -> str:",
            "    stack, output = [], []",
            "    for ch in expr.replace(' ', ''):",
            "        if ch.isalnum():",
            "            output.append(ch)",
            "        elif ch == '(':",
            "            stack.append(ch)",
            "        elif ch == ')':",
            "            while stack and stack[-1] != '(':",
            "                output.append(stack.pop())",
            "            stack.pop()",
            "        else:",
            "            while stack and precedence(stack[-1]) >= precedence(ch):",
            "                output.append(stack.pop())",
            "            stack.append(ch)",
            "    while stack:",
            "        output.append(stack.pop())",
            "    return ''.join(output)",
            "",
            "print(infix_to_postfix('(A+B)*(C-D)'))"
        ]),
        "expected_output": "AB+CD-*",
        "time_complexity": "O(n)",
        "space_complexity": "O(n)",
        "complexity_explanation": "Each character is pushed and popped from the operator stack at most once.",
        "additional_notes": "Placeholder sample program demonstrating Python support alongside C in the same subject.",
        "status": "Published",
        "explanations": [
            (1, 2, "Maps arithmetic operators to numeric precedence levels so * and / bind tighter than + and -."),
            (4, 6, "Initializes the operator stack and output list, then strips spaces and iterates character by character."),
            (7, 8, "Alphanumeric operands are emitted directly to the postfix result in their original relative order."),
            (9, 14, "Parentheses isolate subexpressions: '(' pushes a marker and ')' flushes operators back to that marker."),
            (15, 21, "For operators, flushes higher-or-equal precedence operators before pushing, then drains remaining items."),
            (23, 23, "Runs a verification sample converting (A+B)*(C-D) into AB+CD-*.")
        ],
    },
    {
        "experiment_number": 4,
        "title": "Circular Queue Using Arrays [Sample Slot]",
        "aim": "To implement a Circular Queue that reuses freed front slots via modulo arithmetic.",
        "problem_statement": "Sample placeholder experiment: Implement enqueue and dequeue operations on a fixed-size circular queue.",
        "algorithm": "\n".join([
            "Initialize front = -1, rear = -1, SIZE = 4.",
            "Enqueue(val): Check if (rear + 1) % SIZE == front (Full); otherwise advance rear modulo SIZE and insert.",
            "Dequeue(): Check if front == -1 (Empty); remove queue[front] and advance front modulo SIZE."
        ]),
        "programming_language": "C",
        "source_code": "\n".join([
            "#include <stdio.h>",
            "#define SIZE 4",
            "",
            "int q[SIZE], front = -1, rear = -1;",
            "",
            "void enqueue(int x) {",
            "    if ((rear + 1) % SIZE == front) { printf(\"Queue Full\\n\"); return; }",
            "    if (front == -1) front = 0;",
            "    rear = (rear + 1) % SIZE;",
            "    q[rear] = x;",
            "}",
            "",
            "int dequeue(void) {",
            "    if (front == -1) return -1;",
            "    int val = q[front];",
            "    if (front == rear) front = rear = -1;",
            "    else front = (front + 1) % SIZE;",
            "    return val;",
            "}",
            "",
            "int main(void) {",
            "    enqueue(10); enqueue(20); enqueue(30);",
            "    printf(\"Dequeued: %d\\n\", dequeue());",
            "    enqueue(40); enqueue(50);",
            "    printf(\"Next front: %d\\n\", dequeue());",
            "    return 0;",
            "}"
        ]),
        "expected_output": "Dequeued: 10\nNext front: 20",
        "time_complexity": "O(1)",
        "space_complexity": "O(SIZE)",
        "complexity_explanation": "Modulo index updates keep both enqueue and dequeue strictly constant time.",
        "additional_notes": "Placeholder sample program. Faculty can replace with dynamic circular buffer or menu version.",
        "status": "Published",
        "explanations": [
            (1, 4, "Defines circular queue array of length 4 with sentinel front and rear indices set to -1."),
            (6, 11, "enqueue() detects wrap-around fullness via modulo arithmetic, initializes front on first insert, and stores x."),
            (13, 19, "dequeue() extracts the front element and resets indices to -1 when the last item is removed."),
            (21, 27, "Enqueues values, dequeues 10 to free index 0, wraps around with 40 and 50, and verifies FIFO order.")
        ],
    },
    {
        "experiment_number": 5,
        "title": "Singly Linked List Operations [Sample Slot]",
        "aim": "To dynamically allocate nodes and perform insertion at head and traversal in a Singly Linked List.",
        "problem_statement": "Sample placeholder experiment: Build a singly linked list using struct Node pointers and print all stored values.",
        "algorithm": "\n".join([
            "Define struct Node with integer data and next pointer.",
            "Allocate a new node using malloc(), assign data, and link next to current head.",
            "Update head to the newly created node.",
            "Traverse from head until NULL, printing each node's data."
        ]),
        "programming_language": "C",
        "source_code": "\n".join([
            "#include <stdio.h>",
            "#include <stdlib.h>",
            "",
            "struct Node { int data; struct Node *next; };",
            "",
            "struct Node* insertHead(struct Node *head, int val) {",
            "    struct Node *node = malloc(sizeof(struct Node));",
            "    node->data = val;",
            "    node->next = head;",
            "    return node;",
            "}",
            "",
            "int main(void) {",
            "    struct Node *head = NULL;",
            "    head = insertHead(head, 30);",
            "    head = insertHead(head, 20);",
            "    head = insertHead(head, 10);",
            "    for (struct Node *cur = head; cur; cur = cur->next)",
            "        printf(\"%d -> \", cur->data);",
            "    printf(\"NULL\\n\");",
            "    return 0;",
            "}"
        ]),
        "expected_output": "10 -> 20 -> 30 -> NULL",
        "time_complexity": "O(1) insert head, O(n) traverse",
        "space_complexity": "O(n)",
        "complexity_explanation": "Head insertion updates one pointer in O(1); printing visits all n nodes linearly.",
        "additional_notes": "Placeholder sample program. Extend with deleteNode() and freeList() as needed for your lab manual.",
        "status": "Published",
        "explanations": [
            (1, 4, "Imports stdio/stdlib and defines the self-referential Node struct holding an integer payload and next pointer."),
            (6, 11, "insertHead() allocates a new node on the heap, points it to the existing head, and returns the new head."),
            (13, 21, "Builds the list 10 -> 20 -> 30 by prepending nodes and iterates across next pointers until NULL.")
        ],
    },
    {
        "experiment_number": 6,
        "title": "Binary Search Algorithm (Iterative) [Sample Slot]",
        "aim": "To locate a target key in a sorted array in logarithmic time using iterative binary search.",
        "problem_statement": "Sample placeholder experiment: Given a sorted integer array and a key, return the 0-based index of the key or -1 if not found.",
        "algorithm": "\n".join([
            "Set low = 0 and high = n - 1.",
            "While low <= high, compute mid = low + (high - low) / 2.",
            "If arr[mid] == key, return mid.",
            "If arr[mid] < key, set low = mid + 1; else set high = mid - 1.",
            "Return -1 if the search interval becomes empty."
        ]),
        "programming_language": "C",
        "source_code": "\n".join([
            "#include <stdio.h>",
            "",
            "int binarySearch(const int arr[], int n, int key) {",
            "    int low = 0, high = n - 1;",
            "    while (low <= high) {",
            "        int mid = low + (high - low) / 2;",
            "        if (arr[mid] == key) return mid;",
            "        if (arr[mid] < key) low = mid + 1;",
            "        else high = mid - 1;",
            "    }",
            "    return -1;",
            "}",
            "",
            "int main(void) {",
            "    int data[] = {4, 11, 19, 27, 35, 48, 62};",
            "    printf(\"Found 35 at index %d\\n\", binarySearch(data, 7, 35));",
            "    return 0;",
            "}"
        ]),
        "expected_output": "Found 35 at index 4",
        "time_complexity": "O(log n)",
        "space_complexity": "O(1)",
        "complexity_explanation": "Each comparison halves the remaining search space without recursion stack overhead.",
        "additional_notes": "Placeholder sample program using overflow-safe midpoint calculation low + (high - low) / 2.",
        "status": "Published",
        "explanations": [
            (3, 5, "Initializes inclusive search bounds [low, high] and loops while at least one candidate index remains."),
            (6, 9, "Computes overflow-safe midpoint, checks for exact match, or discards half of the array."),
            (14, 18, "Tests binarySearch() against a sorted 7-element array and prints the index of 35.")
        ],
    },
    {
        "experiment_number": 7,
        "title": "Binary Search Tree (BST) Insertion & Inorder Traversal [Sample Slot]",
        "aim": "To construct a Binary Search Tree and display its elements in sorted ascending order via inorder traversal.",
        "problem_statement": "Sample placeholder experiment: Insert keys into a BST and print the inorder traversal sequence.",
        "algorithm": "\n".join([
            "If root is NULL, create and return a new leaf node.",
            "If key < root->data, recurse into root->left; else recurse into root->right.",
            "Inorder traversal visits Left subtree, prints Root, then visits Right subtree."
        ]),
        "programming_language": "Python",
        "source_code": "\n".join([
            "class Node:",
            "    def __init__(self, val):",
            "        self.val = val",
            "        self.left = None",
            "        self.right = None",
            "",
            "def insert(root, val):",
            "    if root is None:",
            "        return Node(val)",
            "    if val < root.val:",
            "        root.left = insert(root.left, val)",
            "    else:",
            "        root.right = insert(root.right, val)",
            "    return root",
            "",
            "def inorder(root, out):",
            "    if root:",
            "        inorder(root.left, out)",
            "        out.append(root.val)",
            "        inorder(root.right, out)",
            "",
            "tree = None",
            "for v in [40, 20, 60, 10, 30, 50]:",
            "    tree = insert(tree, v)",
            "result = []",
            "inorder(tree, result)",
            "print('Inorder:', result)"
        ]),
        "expected_output": "Inorder: [10, 20, 30, 40, 50, 60]",
        "time_complexity": "O(h) insert, O(n) traversal",
        "space_complexity": "O(n)",
        "complexity_explanation": "Insertion descends height h (O(log n) balanced, O(n) skewed). Inorder visits every node once.",
        "additional_notes": "Placeholder sample program. Faculty can add search, delete, preorder, and postorder functions.",
        "status": "Published",
        "explanations": [
            (1, 5, "Defines a BST Node class holding its value and references to left and right child nodes."),
            (7, 14, "Recursively places smaller keys into the left subtree and larger/equal keys into the right subtree."),
            (16, 20, "Performs Left -> Root -> Right traversal which naturally produces sorted output for a BST."),
            (22, 27, "Inserts six sample values and prints the sorted inorder list.")
        ],
    },
    {
        "experiment_number": 8,
        "title": "Merge Sort (Divide and Conquer) [Sample Slot]",
        "aim": "To sort an unsorted array stably in O(n log n) time using Merge Sort.",
        "problem_statement": "Sample placeholder experiment: Implement recursive divide-and-conquer Merge Sort and display the sorted array.",
        "algorithm": "\n".join([
            "Base case: an array of length 0 or 1 is already sorted.",
            "Split the array into left and right halves at mid = len(arr) // 2.",
            "Recursively sort left and right halves.",
            "Merge the two sorted halves by repeatedly picking the smaller front element."
        ]),
        "programming_language": "Python",
        "source_code": "\n".join([
            "def merge_sort(arr):",
            "    if len(arr) <= 1:",
            "        return arr",
            "    mid = len(arr) // 2",
            "    left = merge_sort(arr[:mid])",
            "    right = merge_sort(arr[mid:])",
            "    merged, i, j = [], 0, 0",
            "    while i < len(left) and j < len(right):",
            "        if left[i] <= right[j]:",
            "            merged.append(left[i]); i += 1",
            "        else:",
            "            merged.append(right[j]); j += 1",
            "    return merged + left[i:] + right[j:]",
            "",
            "print(merge_sort([38, 27, 43, 3, 9, 82, 10]))"
        ]),
        "expected_output": "[3, 9, 10, 27, 38, 43, 82]",
        "time_complexity": "O(n log n)",
        "space_complexity": "O(n)",
        "complexity_explanation": "Dividing produces log n levels; merging across each level takes linear O(n) time and O(n) auxiliary space.",
        "additional_notes": "Placeholder sample program. Easily editable from the Faculty Dashboard.",
        "status": "Published",
        "explanations": [
            (1, 3, "Base case terminates recursion once subarrays have zero or one element."),
            (4, 6, "Divides the list at midpoint and recursively sorts both sublists."),
            (7, 13, "Two-pointer merge combines both sorted halves stably and appends any remaining tail elements.")
        ],
    },
    {
        "experiment_number": 9,
        "title": "Breadth-First Search (BFS) Graph Traversal [Sample Slot]",
        "aim": "To traverse an unweighted graph level-by-level starting from a source vertex using a queue.",
        "problem_statement": "Sample placeholder experiment: Given an adjacency list representation of a graph, print the BFS visit order starting at vertex 0.",
        "algorithm": "\n".join([
            "Mark source vertex visited and enqueue it.",
            "While the queue is non-empty, dequeue vertex u and record it.",
            "For every unvisited neighbor v of u, mark v visited and enqueue v."
        ]),
        "programming_language": "Python",
        "source_code": "\n".join([
            "from collections import deque",
            "",
            "def bfs(graph, start):",
            "    visited = {start}",
            "    queue = deque([start])",
            "    order = []",
            "    while queue:",
            "        u = queue.popleft()",
            "        order.append(u)",
            "        for v in graph[u]:",
            "            if v not in visited:",
            "                visited.add(v)",
            "                queue.append(v)",
            "    return order",
            "",
            "g = {0: [1, 2], 1: [0, 3, 4], 2: [0, 4], 3: [1], 4: [1, 2]}",
            "print('BFS Order:', bfs(g, 0))"
        ]),
        "expected_output": "BFS Order: [0, 1, 2, 3, 4]",
        "time_complexity": "O(V + E)",
        "space_complexity": "O(V)",
        "complexity_explanation": "Each vertex is enqueued once and every adjacency edge is inspected at most twice.",
        "additional_notes": "Placeholder sample program illustrating queue-based graph traversal.",
        "status": "Published",
        "explanations": [
            (1, 1, "Imports deque for O(1) popleft() queue operations."),
            (3, 6, "Initializes the visited set, FIFO queue containing the start vertex, and result list."),
            (7, 14, "Dequeues each vertex, records it, and enqueues all unvisited neighbors level by level."),
            (16, 17, "Defines a 5-vertex undirected adjacency list and outputs the BFS traversal order.")
        ],
    },
    {
        "experiment_number": 10,
        "title": "Hash Table with Linear Probing [Sample Slot]",
        "aim": "To implement open-addressing hash table insertion and collision resolution using linear probing.",
        "problem_statement": "Sample placeholder experiment: Insert a set of integer keys into a hash table of size 7 resolving collisions with (h(k) + i) mod 7.",
        "algorithm": "\n".join([
            "Initialize table of size M with None slots.",
            "Compute primary index idx = key % M.",
            "While table[idx] is occupied, advance idx = (idx + 1) % M.",
            "Store key at the first available slot."
        ]),
        "programming_language": "Python",
        "source_code": "\n".join([
            "M = 7",
            "table = [None] * M",
            "",
            "def insert_key(key: int) -> None:",
            "    idx = key % M",
            "    for _ in range(M):",
            "        if table[idx] is None:",
            "            table[idx] = key",
            "            return",
            "        idx = (idx + 1) % M",
            "    raise OverflowError('Hash table is full')",
            "",
            "for k in [50, 700, 76, 85, 92]:",
            "    insert_key(k)",
            "print('Hash Table:', table)"
        ]),
        "expected_output": "Hash Table: [700, 50, 85, 92, None, None, 76]",
        "time_complexity": "O(1) average, O(M) worst",
        "space_complexity": "O(M)",
        "complexity_explanation": "Under low load factor, probing terminates in constant steps; heavy clustering degrades to O(M).",
        "additional_notes": "Placeholder sample program. Replace or expand with search and tombstone deletion.",
        "status": "Published",
        "explanations": [
            (1, 2, "Creates a fixed 7-slot hash table initialized with None to mark empty buckets."),
            (4, 11, "Computes key % M and probes linearly modulo M until an open bucket is found."),
            (13, 15, "Inserts five keys (note 50, 85, and 92 collide at index 1) and prints the resulting slots.")
        ],
    },
    {
        "experiment_number": 11,
        "title": "Dijkstra's Shortest Path Algorithm [Coming Soon Slot]",
        "aim": "To find shortest paths from a single source vertex to all other vertices in a weighted graph with non-negative weights.",
        "problem_statement": "Coming Soon placeholder slot — faculty will publish complete source code and line-by-line walkthrough prior to Week 11 lab session.",
        "algorithm": "Pending publication by faculty.",
        "programming_language": "C",
        "source_code": "",
        "expected_output": "",
        "time_complexity": "O((V + E) log V)",
        "space_complexity": "O(V)",
        "complexity_explanation": "Uses a min-priority queue to greedily settle closest vertices.",
        "additional_notes": "Marked Coming Soon as an example of faculty-controlled staged release.",
        "status": "Coming Soon",
        "explanations": [],
    },
    {
        "experiment_number": 12,
        "title": "AVL Balanced Binary Search Tree [Coming Soon Slot]",
        "aim": "To implement self-balancing AVL tree insertions with LL, RR, LR, and RL rotations.",
        "problem_statement": "Coming Soon placeholder slot — faculty will publish complete source code and line-by-line walkthrough prior to Week 12 lab session.",
        "algorithm": "Pending publication by faculty.",
        "programming_language": "C",
        "source_code": "",
        "expected_output": "",
        "time_complexity": "O(log n)",
        "space_complexity": "O(n)",
        "complexity_explanation": "Height balancing maintains a strict O(log n) bound on search and insertion.",
        "additional_notes": "Marked Coming Soon as an example of faculty-controlled staged release.",
        "status": "Coming Soon",
        "explanations": [],
    },
]


def seed_database() -> None:
    """Seed default departments and initial DSA sample subject if absent."""
    for code, name in DEFAULT_DEPARTMENTS:
        if not Department.query.filter((Department.code == code) | (Department.name == name)).first():
            db.session.add(Department(code=code, name=name))
    db.session.flush()

    # Optional environment-configured initial faculty account (no hardcoded literal secrets).
    env_faculty_email = os.environ.get("LABMATE_ADMIN_EMAIL", "").strip().lower()
    env_faculty_password = os.environ.get("LABMATE_ADMIN_PASSWORD", "").strip()
    initial_faculty = None
    if env_faculty_email and env_faculty_password:
        initial_faculty = User.query.filter_by(email=env_faculty_email).first()
        if not initial_faculty:
            initial_faculty = User(
                name=os.environ.get("LABMATE_ADMIN_NAME", "Lab Faculty Administrator"),
                email=env_faculty_email,
                role="faculty",
                department=os.environ.get("LABMATE_ADMIN_DEPARTMENT", "CSE"),
                designation=os.environ.get("LABMATE_ADMIN_DESIGNATION", "Associate Professor"),
                bio="Department laboratory coordinator and course instructor.",
            )
            initial_faculty.set_password(env_faculty_password)
            db.session.add(initial_faculty)
            db.session.flush()
    else:
        initial_faculty = User.query.filter_by(role="faculty").order_by(User.id.asc()).first()

    if Subject.query.count() > 0:
        db.session.commit()
        return

    dsa_subject = Subject(
        subject_name="Data Structures and Algorithms Lab",
        subject_code="CS301L",
        semester="Semester 3",
        department="CSE",
        description=(
            "Core undergraduate laboratory course covering linear and non-linear data structures, "
            "searching, sorting, trees, graphs, and hashing with line-by-line code explanations. "
            "Includes 10 published sample program slots and 2 Coming Soon slots that faculty can freely edit or replace."
        ),
        icon_name="fa-diagram-project",
        academic_year="2026-2027",
        status="Active",
        created_by=initial_faculty.id if initial_faculty else None,
    )
    db.session.add(dsa_subject)
    db.session.flush()

    for entry in SAMPLE_DSA_EXPERIMENTS:
        program = Program(
            subject_id=dsa_subject.id,
            experiment_number=entry["experiment_number"],
            title=entry["title"],
            aim=entry["aim"],
            problem_statement=entry["problem_statement"],
            algorithm=entry["algorithm"],
            source_code=entry["source_code"],
            programming_language=entry["programming_language"],
            expected_output=entry["expected_output"],
            time_complexity=entry["time_complexity"],
            space_complexity=entry["space_complexity"],
            complexity_explanation=entry["complexity_explanation"],
            additional_notes=entry["additional_notes"],
            status=entry["status"],
        )
        db.session.add(program)
        db.session.flush()

        for seq, (start_line, end_line, text) in enumerate(entry["explanations"], start=1):
            db.session.add(
                ProgramExplanation(
                    program_id=program.id,
                    start_line=start_line,
                    end_line=end_line,
                    explanation=text,
                    sequence_number=seq,
                )
            )

    db.session.add(
        Notification(
            title="DSA Lab Published (10 Experiments Ready)",
            message="Experiments 1–10 for Data Structures and Algorithms Lab (CS301L) are now available with line-by-line explanations. Experiments 11–12 are marked Coming Soon.",
        )
    )
    db.session.commit()
