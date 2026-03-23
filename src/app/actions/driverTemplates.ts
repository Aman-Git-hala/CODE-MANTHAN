
export function generateDriver(language: string, userCode: string, functionName: string, signature: any, testCases: any[]) {
    switch (language) {
        case 'javascript': return generateJS(userCode, functionName, testCases);
        case 'python': return generatePython(userCode, functionName, testCases);
        case 'cpp': return generateCPP(userCode, functionName, signature, testCases);
        case 'java': return generateJava(userCode, functionName, signature, testCases);
        case 'c': return generateC(userCode, functionName, signature, testCases);
        default: return userCode;
    }
}

// --- JAVASCRIPT ---
function generateJS(userCode: string, functionName: string, testCases: any[]): string {
    return `
${userCode}

// --- Driver ---
const tests = ${JSON.stringify(testCases)};
const results = [];
let passed = 0;

async function run() {
    try {
        if (typeof ${functionName} !== 'function') {
            console.log("JUDGE0_OUTPUT_START");
            console.log(JSON.stringify({ error: "Function '${functionName}' is not defined." }));
            console.log("JUDGE0_OUTPUT_END");
            return;
        }

        for (let i = 0; i < tests.length; i++) {
            const test = tests[i];
            try {
                let args = JSON.parse(test.input);
                if (!Array.isArray(args)) args = [args];

                const expected = JSON.parse(test.output);
                const result = await ${functionName}(...args);

                const resultStr = JSON.stringify(result);
                const expectedStr = JSON.stringify(expected);

                if (resultStr === expectedStr) {
                    passed++;
                    results.push({ status: 'Passed' });
                } else {
                    results.push({
                        status: 'Failed',
                        input: test.input,
                        expected: expected,
                        actual: result
                    });
                }
            } catch (err) {
                results.push({ status: 'Runtime Error', error: err.message });
            }
        }

        console.log("JUDGE0_OUTPUT_START");
        console.log(JSON.stringify({
            passed,
            total: tests.length,
            results,
            allPassed: passed === tests.length
        }));
        console.log("JUDGE0_OUTPUT_END");

    } catch (err) {
        console.log("JUDGE0_OUTPUT_START");
        console.log(JSON.stringify({ error: "Runtime Error: " + err.message }));
        console.log("JUDGE0_OUTPUT_END");
    }
}

run();
`;
}

// --- PYTHON ---
function generatePython(userCode: string, functionName: string, testCases: any[]): string {
    return `
import json
import sys
import copy

# User Code
${userCode}

# Driver
def run():
    tests = ${JSON.stringify(testCases)}
    results = []
    passed = 0

    if '${functionName}' not in globals():
        print("JUDGE0_OUTPUT_START")
        print(json.dumps({"error": "Function '${functionName}' not defined"}))
        print("JUDGE0_OUTPUT_END")
        return

    func = globals()['${functionName}']

    for test in tests:
        try:
            try:
                args = json.loads(test['input'])
                if not isinstance(args, list): args = [args]
            except:
                args = test['input'].split()
                new_args = []
                for a in args:
                    try:
                        if '.' in a: new_args.append(float(a))
                        else: new_args.append(int(a))
                    except: new_args.append(a)
                args = new_args

            expected = json.loads(test['output'])

            result = func(*copy.deepcopy(args))

            if result == expected:
                passed += 1
                results.append({"status": "Passed"})
            else:
                results.append({
                    "status": "Failed",
                    "input": test['input'],
                    "expected": expected,
                    "actual": result
                })
        except Exception as e:
            results.append({"status": "Runtime Error", "error": str(e)})

    print("JUDGE0_OUTPUT_START")
    print(json.dumps({
        "passed": passed,
        "total": len(tests),
        "results": results,
        "allPassed": passed == len(tests)
    }))
    print("JUDGE0_OUTPUT_END")

if __name__ == "__main__":
    try:
        run()
    except Exception as e:
        print("JUDGE0_OUTPUT_START")
        print(json.dumps({"error": "Runtime Error: " + str(e)}))
        print("JUDGE0_OUTPUT_END")
`;
}

// ===========================================================================
// C++
// ===========================================================================

const CPP_IMPORTS = `#include <iostream>
#include <vector>
#include <string>
#include <algorithm>
#include <sstream>
#include <map>
#include <unordered_map>
#include <set>
#include <unordered_set>
#include <queue>
#include <stack>
#include <climits>
#include <cmath>
#include <numeric>

using namespace std;`;

const CPP_STRUCTS = `
struct ListNode {
    int val;
    ListNode *next;
    ListNode() : val(0), next(nullptr) {}
    ListNode(int x) : val(x), next(nullptr) {}
    ListNode(int x, ListNode *next) : val(x), next(next) {}
};

struct TreeNode {
    int val;
    TreeNode *left;
    TreeNode *right;
    TreeNode() : val(0), left(nullptr), right(nullptr) {}
    TreeNode(int x) : val(x), left(nullptr), right(nullptr) {}
    TreeNode(int x, TreeNode *left, TreeNode *right) : val(x), left(left), right(right) {}
};
`;

const CPP_HELPERS = `
ListNode* createListNode(const vector<int>& vals) {
    if (vals.empty()) return nullptr;
    ListNode* head = new ListNode(vals[0]);
    ListNode* curr = head;
    for (size_t i = 1; i < vals.size(); ++i) {
        curr->next = new ListNode(vals[i]);
        curr = curr->next;
    }
    return head;
}

void printListNode(ListNode* head) {
    cout << "[";
    while (head) {
        cout << head->val;
        if (head->next) cout << ",";
        head = head->next;
    }
    cout << "]";
}

template <typename T>
void printVector(const vector<T>& vec) {
    cout << "[";
    for (size_t i = 0; i < vec.size(); ++i) {
        cout << vec[i];
        if (i < vec.size() - 1) cout << ",";
    }
    cout << "]";
}

template<typename T> void printResult(T val) { cout << val; }
void printResult(string val) { cout << "\\"" << val << "\\""; }
void printResult(bool val) { cout << (val ? "true" : "false"); }
void printResult(vector<int> val) { printVector(val); }
void printResult(vector<string> val) {
    cout << "[";
    for (size_t i = 0; i < val.size(); ++i) {
        cout << "\\"" << val[i] << "\\"";
        if (i < val.size() - 1) cout << ",";
    }
    cout << "]";
}
void printResult(ListNode* val) { printListNode(val); }
void printResult(TreeNode* val) { cout << "null"; }
`;

function generateCPP(userCode: string, functionName: string, signature: any, testCases: any[]): string {
    const inputs = signature.input as string[];
    const outputType = signature.output as string;

    let mainBody = '';

    testCases.forEach((test, idx) => {
        let rawArgs: any[] = [];
        try {
            const parsed = JSON.parse(test.input);
            if (Array.isArray(parsed)) rawArgs = parsed;
            else rawArgs = [parsed];
        } catch (e) {
            const parsed = JSON.parse('[' + test.input + ']');
            rawArgs = parsed;
        }

        let vars = '';
        let callArgs = [];

        for (let i = 0; i < inputs.length; i++) {
            const type = inputs[i];
            const val = rawArgs[i];
            const varName = `arg_${idx}_${i}`;

            if (type === 'int') vars += `    int ${varName} = ${val};\n`;
            else if (type === 'float') vars += `    float ${varName} = ${val};\n`;
            else if (type === 'string') vars += `    string ${varName} = "${val}";\n`;
            else if (type === 'boolean') vars += `    bool ${varName} = ${val ? 'true' : 'false'};\n`;
            else if (type === 'int[]') vars += `    vector<int> ${varName} = {${Array.isArray(val) ? val.join(',') : ''}};\n`;
            else if (type === 'string[]') {
                const quoted = Array.isArray(val) ? val.map((s: string) => `"${s}"`).join(',') : '';
                vars += `    vector<string> ${varName} = {${quoted}};\n`;
            }
            else if (type === 'ListNode') vars += `    ListNode* ${varName} = createListNode({${Array.isArray(val) ? val.join(',') : ''}});\n`;
            else vars += `    // Unknown type ${type}\n`;

            callArgs.push(varName);
        }

        const isVoid = outputType === 'void';
        const resultVar = `result_${idx}`;

        mainBody += `
    {
        ${vars}
        cout << "{ \\"status\\": ";
        try {
            ${isVoid ? '' : `auto ${resultVar} = `}${functionName}(${callArgs.join(', ')});
            cout << "\\"Run\\", \\"actual\\": ";
            ${isVoid ? 'cout << "null"' : `printResult(${resultVar})`};
        } catch (...) {
             cout << "\\"Runtime Error\\"";
        }
        cout << "}";
        if (${idx} < ${testCases.length - 1}) cout << ",";
        cout << endl;
    }
`;
    });

    return `
${CPP_IMPORTS}
${CPP_STRUCTS}
${CPP_HELPERS}

// --- User Code ---
${userCode}

int main() {
    cout << "JUDGE0_OUTPUT_START" << endl;
    cout << "[";
    ${mainBody}
    cout << "]" << endl;
    cout << "JUDGE0_OUTPUT_END" << endl;
    return 0;
}
`;
}

// ===========================================================================
// JAVA — full LeetCode-style driver
// ===========================================================================

function javaTypeFor(sigType: string): string {
    switch (sigType) {
        case 'int': return 'int';
        case 'float': return 'double';
        case 'string': return 'String';
        case 'boolean': return 'boolean';
        case 'int[]': return 'int[]';
        case 'string[]': return 'String[]';
        case 'ListNode': return 'ListNode';
        case 'TreeNode': return 'TreeNode';
        case 'void': return 'void';
        default: return 'Object';
    }
}

function javaBoxedTypeFor(sigType: string): string {
    switch (sigType) {
        case 'int': return 'Integer';
        case 'float': return 'Double';
        case 'boolean': return 'Boolean';
        default: return javaTypeFor(sigType);
    }
}

function javaParseLiteral(sigType: string, val: any, varName: string): string {
    if (sigType === 'int') return `int ${varName} = ${val};`;
    if (sigType === 'float') return `double ${varName} = ${val};`;
    if (sigType === 'string') return `String ${varName} = "${val}";`;
    if (sigType === 'boolean') return `boolean ${varName} = ${val ? 'true' : 'false'};`;
    if (sigType === 'int[]') {
        const arr = Array.isArray(val) ? val.join(', ') : '';
        return `int[] ${varName} = new int[]{${arr}};`;
    }
    if (sigType === 'string[]') {
        const arr = Array.isArray(val) ? val.map((s: string) => `"${s}"`).join(', ') : '';
        return `String[] ${varName} = new String[]{${arr}};`;
    }
    if (sigType === 'ListNode') {
        const arr = Array.isArray(val) ? val.join(', ') : '';
        return `ListNode ${varName} = createListNode(new int[]{${arr}});`;
    }
    return `Object ${varName} = null; // unsupported type: ${sigType}`;
}

function javaPrintResult(sigType: string, expr: string): string {
    if (sigType === 'int' || sigType === 'float' || sigType === 'boolean') {
        return `System.out.print(${expr});`;
    }
    if (sigType === 'string') {
        return `System.out.print("\\"" + ${expr} + "\\"");`;
    }
    if (sigType === 'int[]') {
        return `printIntArray(${expr});`;
    }
    if (sigType === 'string[]') {
        return `printStringArray(${expr});`;
    }
    if (sigType === 'ListNode') {
        return `printListNode(${expr});`;
    }
    if (sigType === 'void') {
        return `System.out.print("null");`;
    }
    return `System.out.print(${expr});`;
}

function generateJava(userCode: string, functionName: string, signature: any, testCases: any[]): string {
    const inputs = (signature?.input || []) as string[];
    const outputType = (signature?.output || 'int') as string;
    const retType = javaTypeFor(outputType);
    const isVoid = outputType === 'void';

    // Build the method call args typing
    const methodParams = inputs.map((t: string, i: number) => `${javaTypeFor(t)} arg${i}`).join(', ');

    // Build test case blocks
    let testBlocks = '';
    testCases.forEach((test, idx) => {
        let rawArgs: any[] = [];
        try {
            const parsed = JSON.parse(test.input);
            if (Array.isArray(parsed)) rawArgs = parsed;
            else rawArgs = [parsed];
        } catch (e) {
            rawArgs = [test.input];
        }

        let varDecls = '';
        let callArgs: string[] = [];

        for (let i = 0; i < inputs.length; i++) {
            const varName = `arg_${idx}_${i}`;
            varDecls += `            ${javaParseLiteral(inputs[i], rawArgs[i], varName)}\n`;
            callArgs.push(varName);
        }

        const resultVar = `result_${idx}`;

        testBlocks += `
            {
${varDecls}
                System.out.print("{ \\"status\\": ");
                try {
                    ${isVoid ? '' : `${retType} ${resultVar} = `}sol.${functionName}(${callArgs.join(', ')});
                    System.out.print("\\"Run\\", \\"actual\\": ");
                    ${isVoid ? 'System.out.print("null")' : javaPrintResult(outputType, resultVar)};
                } catch (Exception e) {
                    System.out.print("\\"Runtime Error\\", \\"error\\": \\"" + e.getMessage() + "\\"");
                }
                System.out.print("}");
                ${idx < testCases.length - 1 ? 'System.out.print(",");' : ''}
                System.out.println();
            }
`;
    });

    // Determine if we need ListNode/TreeNode structs
    const allTypes = [...inputs, outputType];
    const needsListNode = allTypes.includes('ListNode');
    const needsTreeNode = allTypes.includes('TreeNode');

    let structs = '';
    if (needsListNode) {
        structs += `
class ListNode {
    int val;
    ListNode next;
    ListNode() {}
    ListNode(int val) { this.val = val; }
    ListNode(int val, ListNode next) { this.val = val; this.next = next; }
}
`;
    }
    if (needsTreeNode) {
        structs += `
class TreeNode {
    int val;
    TreeNode left;
    TreeNode right;
    TreeNode() {}
    TreeNode(int val) { this.val = val; }
    TreeNode(int val, TreeNode left, TreeNode right) { this.val = val; this.left = left; this.right = right; }
}
`;
    }

    return `
import java.util.*;
import java.util.stream.*;

${structs}

class Solution {
    ${userCode}
}

public class Main {
    ${needsListNode ? `
    static ListNode createListNode(int[] vals) {
        if (vals.length == 0) return null;
        ListNode head = new ListNode(vals[0]);
        ListNode curr = head;
        for (int i = 1; i < vals.length; i++) {
            curr.next = new ListNode(vals[i]);
            curr = curr.next;
        }
        return head;
    }

    static void printListNode(ListNode head) {
        System.out.print("[");
        while (head != null) {
            System.out.print(head.val);
            if (head.next != null) System.out.print(",");
            head = head.next;
        }
        System.out.print("]");
    }
    ` : ''}

    static void printIntArray(int[] arr) {
        System.out.print("[");
        for (int i = 0; i < arr.length; i++) {
            System.out.print(arr[i]);
            if (i < arr.length - 1) System.out.print(",");
        }
        System.out.print("]");
    }

    static void printStringArray(String[] arr) {
        System.out.print("[");
        for (int i = 0; i < arr.length; i++) {
            System.out.print("\\"" + arr[i] + "\\"");
            if (i < arr.length - 1) System.out.print(",");
        }
        System.out.print("]");
    }

    public static void main(String[] args) {
        Solution sol = new Solution();
        System.out.println("JUDGE0_OUTPUT_START");
        System.out.print("[");
${testBlocks}
        System.out.println("]");
        System.out.println("JUDGE0_OUTPUT_END");
    }
}
`;
}

// ===========================================================================
// C — function-based driver
// ===========================================================================

function cTypeFor(sigType: string): string {
    switch (sigType) {
        case 'int': return 'int';
        case 'float': return 'double';
        case 'string': return 'char*';
        case 'boolean': return 'int';
        case 'int[]': return 'int*';
        case 'void': return 'void';
        default: return 'int';
    }
}

function cParseLiteral(sigType: string, val: any, varName: string): string {
    if (sigType === 'int') return `int ${varName} = ${val};`;
    if (sigType === 'float') return `double ${varName} = ${val};`;
    if (sigType === 'boolean') return `int ${varName} = ${val ? '1' : '0'};`;
    if (sigType === 'string') return `char* ${varName} = "${val}";`;
    if (sigType === 'int[]') {
        const arr = Array.isArray(val) ? val : [];
        return `int ${varName}_arr[] = {${arr.join(', ')}};\n    int* ${varName} = ${varName}_arr;\n    int ${varName}_size = ${arr.length};`;
    }
    return `int ${varName} = 0; // unsupported type: ${sigType}`;
}

function cPrintResult(sigType: string, expr: string, sizeExpr?: string): string {
    if (sigType === 'int') return `printf("%d", ${expr});`;
    if (sigType === 'float') return `printf("%g", ${expr});`;
    if (sigType === 'boolean') return `printf(${expr} ? "true" : "false");`;
    if (sigType === 'string') return `printf("\\"%s\\"", ${expr});`;
    if (sigType === 'int[]') {
        // For C, we need the return size — we'll use a convention: user returns size via pointer
        return `{
            printf("[");
            for (int _pi = 0; _pi < ${sizeExpr || '0'}; _pi++) {
                printf("%d", ${expr}[_pi]);
                if (_pi < ${sizeExpr || '0'} - 1) printf(",");
            }
            printf("]");
        }`;
    }
    if (sigType === 'void') return `printf("null");`;
    return `printf("%d", ${expr});`;
}

function generateC(userCode: string, functionName: string, signature: any, testCases: any[]): string {
    const inputs = (signature?.input || []) as string[];
    const outputType = (signature?.output || 'int') as string;
    const isVoid = outputType === 'void';
    const returnsArray = outputType === 'int[]';

    let testBlocks = '';

    testCases.forEach((test, idx) => {
        let rawArgs: any[] = [];
        try {
            const parsed = JSON.parse(test.input);
            if (Array.isArray(parsed)) rawArgs = parsed;
            else rawArgs = [parsed];
        } catch (e) {
            rawArgs = [test.input];
        }

        let varDecls = '';
        let callArgs: string[] = [];

        for (let i = 0; i < inputs.length; i++) {
            const varName = `arg_${idx}_${i}`;
            varDecls += `        ${cParseLiteral(inputs[i], rawArgs[i], varName)}\n`;
            callArgs.push(varName);
            // For int[] args, also pass the size
            if (inputs[i] === 'int[]') {
                callArgs.push(`${varName}_size`);
            }
        }

        // For functions returning int[], we need a returnSize parameter
        if (returnsArray) {
            varDecls += `        int returnSize_${idx} = 0;\n`;
            callArgs.push(`&returnSize_${idx}`);
        }

        const resultVar = `result_${idx}`;

        testBlocks += `
    {
${varDecls}
        printf("{ \\"status\\": ");
        ${isVoid ? '' : `${cTypeFor(outputType)} ${returnsArray ? '*' : ''}${resultVar} = `}${functionName}(${callArgs.join(', ')});
        printf("\\"Run\\", \\"actual\\": ");
        ${isVoid ? 'printf("null")' : cPrintResult(outputType, resultVar, returnsArray ? `returnSize_${idx}` : undefined)};
        printf("}");
        ${idx < testCases.length - 1 ? 'printf(",");' : ''}
        printf("\\n");
    }
`;
    });

    return `
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <limits.h>
#include <math.h>

// --- User Code ---
${userCode}

int main() {
    printf("JUDGE0_OUTPUT_START\\n");
    printf("[");
${testBlocks}
    printf("]\\n");
    printf("JUDGE0_OUTPUT_END\\n");
    return 0;
}
`;
}
