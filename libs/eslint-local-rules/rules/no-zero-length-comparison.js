/**
 * Positions in which a value is only ever coerced to a boolean, so a bare
 * `x.length` (a number) may be used without an explicit `!!`.
 */
const isBooleanContext = (node) => {
  const { parent } = node;

  if (!parent) {
    return false;
  }

  switch (parent.type) {
    case 'IfStatement':
    case 'WhileStatement':
    case 'DoWhileStatement':
    case 'ForStatement':
    case 'ConditionalExpression':
      return parent.test === node;
    case 'UnaryExpression':
      return parent.operator === '!';
    case 'LogicalExpression':
      /**
       * `a && x.length` only has its truthiness inspected if the surrounding
       * logical expression is itself in a boolean context.
       */
      return (parent.operator === '&&' || parent.operator === '||') && isBooleanContext(parent);
    default:
      return false;
  }
};

/**
 * Detects an optional link anywhere in the chain that produces the `.length`
 * value, including the `ChainExpression` wrapper the parser adds.
 */
const hasOptionalChain = (node) => {
  if (!node || typeof node.type !== 'string') {
    return false;
  }

  switch (node.type) {
    case 'ChainExpression':
      return true;
    case 'MemberExpression':
      return node.optional === true || hasOptionalChain(node.object);
    case 'CallExpression':
      return node.optional === true || hasOptionalChain(node.callee);
    case 'TSNonNullExpression':
    case 'TSAsExpression':
      return hasOptionalChain(node.expression);
    default:
      return false;
  }
};

/**
 * Finds the `.length` member access on one side of the comparison, unwrapping
 * the `ChainExpression` node that wraps an optional chain.
 */
const getLengthAccess = (node) => {
  const expression = node.type === 'ChainExpression' ? node.expression : node;

  if (expression.type !== 'MemberExpression' || expression.computed) {
    return null;
  }

  if (expression.property.type !== 'Identifier' || expression.property.name !== 'length') {
    return null;
  }

  return expression;
};

/**
 * Maps a comparison against `0` or `1` onto the emptiness check it expresses.
 *
 * `safeWhenOptional` records whether the rewrite still holds when the subject
 * is optionally chained and therefore may be `undefined`. Only `> 0` and
 * `>= 1` survive, because `undefined` compares `false` against both, which
 * matches the falsiness of `undefined`. Every other operator flips.
 *
 * @param {string} operator the comparison operator
 * @param {number} value the literal being compared against
 * @returns {{ kind: 'empty' | 'nonEmpty', safeWhenOptional: boolean } | null}
 */
const classifyComparison = (operator, value) => {
  if (value === 0) {
    switch (operator) {
      case '===':
      case '==':
      case '<=':
        return { kind: 'empty', safeWhenOptional: false };
      case '!==':
      case '!=':
        return { kind: 'nonEmpty', safeWhenOptional: false };
      case '>':
        return { kind: 'nonEmpty', safeWhenOptional: true };
      default:
        return null;
    }
  }

  if (value === 1) {
    switch (operator) {
      case '<':
        return { kind: 'empty', safeWhenOptional: false };
      case '>=':
        return { kind: 'nonEmpty', safeWhenOptional: true };
      default:
        return null;
    }
  }

  return null;
};

module.exports = {
  meta: {
    type: 'suggestion',
    fixable: 'code',
    docs: {
      description: 'Disallow comparing `.length` against zero. Use the implicit truthiness of the length instead.',
      rationale:
        'A length is never negative, so `x.length === 0` and `x.length > 0` are just verbose spellings of `!x.length` and `x.length`. Standardising on the implicit form keeps emptiness checks consistent across the codebase and reads closer to the intent ("is it empty?") than to the mechanics.',
    },
    messages: {
      preferImplicitCheck: 'Use `{{replacement}}` instead of comparing `.length` against {{value}}.',
      optionalChainedComparison:
        'Comparing an optionally-chained `.length` against {{value}} is not equivalent to the implicit check: when the subject is absent the comparison and the truthiness check disagree. Rewrite this deliberately rather than relying on an automatic fix.',
    },
    schema: [],
  },
  create(context) {
    const { sourceCode } = context;

    return {
      BinaryExpression(node) {
        // Yoda forms such as `0 === x.length` are not handled here because `yoda`
        // (part of the `eslint-config-airbnb-extended` ruleset) already rejects them.
        if (node.right.type !== 'Literal' || typeof node.right.value !== 'number') {
          return;
        }

        const lengthAccess = getLengthAccess(node.left);

        if (!lengthAccess) {
          return;
        }

        const comparison = classifyComparison(node.operator, node.right.value);

        if (!comparison) {
          return;
        }

        const isOptional = hasOptionalChain(node.left);

        if (isOptional && !comparison.safeWhenOptional) {
          context.report({
            node,
            messageId: 'optionalChainedComparison',
            data: { value: node.right.value },
          });

          return;
        }

        const text = sourceCode.getText(node.left);

        let replacement;

        if (comparison.kind === 'empty') {
          replacement = `!${text}`;
        } else {
          replacement = isBooleanContext(node) ? text : `!!${text}`;
        }

        context.report({
          node,
          messageId: 'preferImplicitCheck',
          data: { replacement, value: node.right.value },
          fix: (fixer) => fixer.replaceText(node, replacement),
        });
      },
    };
  },
};
