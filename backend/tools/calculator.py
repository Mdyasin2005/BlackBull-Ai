# X:\New\backend\tools\calculator.py

import ast
import operator

_SAFE_OPERATORS = {
    ast.Add: operator.add,
    ast.Sub: operator.sub,
    ast.Mult: operator.mul,
    ast.Div: operator.truediv,
    ast.FloorDiv: operator.floordiv,
    ast.Mod: operator.mod,
    ast.Pow: operator.pow,
    ast.USub: operator.neg,
    ast.UAdd: operator.pos,
}


def _eval_node(node: ast.AST) -> float | int:
    if isinstance(node, ast.Constant) and isinstance(node.value, (int, float)):
        return node.value
    if isinstance(node, ast.UnaryOp) and type(node.op) in _SAFE_OPERATORS:
        return _SAFE_OPERATORS[type(node.op)](_eval_node(node.operand))
    if isinstance(node, ast.BinOp) and type(node.op) in _SAFE_OPERATORS:
        left = _eval_node(node.left)
        right = _eval_node(node.right)
        return _SAFE_OPERATORS[type(node.op)](left, right)
    raise ValueError("Unsupported math expression.")


def calculate(expression: str) -> str:
    """
    Safely evaluates a basic arithmetic expression (e.g., '(145 * 3) + 28 / 4').
    """
    try:
        parsed = ast.parse(expression.strip(), mode="eval")
        result = _eval_node(parsed.body)
        return str(result)
    except ZeroDivisionError:
        return "Error: Division by zero."
    except Exception:
        return "Error: Could not evaluate expression safely."