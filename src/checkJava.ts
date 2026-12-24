import { parser } from '@lezer/java'
import type { SyntaxNode } from '@lezer/common'
import type { Lab } from './labs.ts'

// Interpret a small, finite set of Java expressions. No host code execution,
// reflection, arbitrary calls, loops, file access or network access.
type Value = number | boolean | string
type Env = Map<string, Value>
type Expression = { type: string; read: (env: Env) => Value }
type Statement = (env: Env) => Value | undefined
const numeric = ['int', 'long', 'double']
const compatible = (target: string, source: string) =>
  target === source || (numeric.includes(source) && numeric.indexOf(source) <= numeric.indexOf(target))
const math = new Map<string, (a: number, b: number) => number>([
  ['abs', Math.abs], ['max', Math.max], ['min', Math.min], ['floor', Math.floor],
  ['cos', Math.cos], ['sin', Math.sin], ['sqrt', Math.sqrt], ['pow', Math.pow],
  ['toRadians', a => a * Math.PI / 180], ['toDegrees', a => a * 180 / Math.PI],
])

function children(node: SyntaxNode) {
  const result: SyntaxNode[] = []
  for (let child = node.firstChild; child; child = child.nextSibling) {
    if (!child.name.endsWith('Comment')) result.push(child)
  }
  return result
}

function value(raw: string): Value {
  if (raw === 'true' || raw === 'false') return raw === 'true'
  if (raw.startsWith('Mode.')) return raw
  if (raw.startsWith('"')) return JSON.parse(raw)
  return Number(raw)
}

function compile(lab: Lab, body: string) {
  if (body.length > 4000) throw Error('Keep this method under 4,000 characters.')
  const head = 'class Practice { ' + lab.method + ' {\n'
  const source = head + body + '\n}}'
  const tree = parser.parse(source)
  const text = (node: SyntaxNode) => source.slice(node.from, node.to)
  function fail(node: SyntaxNode, message: string): never {
    const line = body.slice(0, Math.max(0, node.from - head.length)).split('\n').length
    throw Error('Line ' + line + ' · ' + message)
  }
  tree.iterate({ enter(node) {
    if (node.type.isError) fail(node.node, 'Check for a missing semicolon, bracket or expression.')
  } })
  const block = tree.topNode.getChild('ClassDeclaration')?.getChild('ClassBody')?.getChild('MethodDeclaration')?.getChild('Block')
  if (!block || block.to !== source.length - 1) throw Error('Write just the method body inside the supplied braces.')

  const returnType = lab.method.split(' ')[0]
  const params = lab.method.split('(')[1].slice(0, -1).split(', ').map(pair => pair.split(' '))
  const vars = new Map(params.map(([type, name]) => [name, type]))
  const memory: Env = new Map()
  for (const [, type, name, initial] of (lab.fields || '').matchAll(/(long|boolean|int|double) (\w+)(?: = ([^;]+))?;/g)) {
    vars.set(name, type)
    memory.set(name, initial ? value(initial) : type === 'boolean' ? false : 0)
  }
  function expect(node: SyntaxNode, type: string, expr: Expression) {
    if (!compatible(type, expr.type)) fail(node, 'Expected ' + type + ' but found ' + expr.type + '.')
    return expr
  }
  function expression(node: SyntaxNode): Expression {
    const name = text(node)
    const [a, op, b, , c] = children(node)
    const literal = (type: string, result: Value) => ({ type, read: () => result })
    switch (node.name) {
      case 'Identifier': {
        const type = vars.get(name)
        if (!type) fail(node, 'Unknown variable “' + name + '”. Check the names in the method header.')
        return { type, read: env => env.get(name) ?? fail(node, 'Set ' + name + ' before using it.') }
      }
      case 'StringLiteral': return literal('String', value(name))
      case 'BooleanLiteral': return literal('boolean', value(name))
      case 'IntegerLiteral':
      case 'FloatingPointLiteral': {
        const n = Number(name.replaceAll('_', '').replace(/[dDlL]$/, ''))
        if (!Number.isFinite(n) || /^0[0-9]/.test(name)) fail(node, 'Use ordinary decimal numbers in these exercises.')
        return literal(node.name === 'FloatingPointLiteral' ? 'double' : /[lL]$/.test(name) ? 'long' : 'int', n)
      }
      case 'ParenthesizedExpression': return expression(op)
      case 'FieldAccess':
        if (name === 'Math.PI') return literal('double', Math.PI)
        if (name === 'Double.NaN') return literal('double', NaN)
        if (lab.fields?.includes('enum Mode') && /^Mode\.(DISABLED|AUTO|TELEOP)$/.test(name)) return literal('Mode', name)
        break
      case 'MethodInvocation': {
        if (!b || !node.lastChild || node.lastChild.name !== 'ArgumentList') break
        const fn = text(b)
        const finite = text(a) === 'Double' && fn === 'isFinite'
        const call = text(a) === 'Math' && math.get(fn)
        if (!call && !finite) break
        const args = children(node.lastChild).filter(x => !['(', ',', ')'].includes(x.name)).map(x => expect(node, 'double', expression(x)))
        if (args.length !== (['min', 'max', 'pow'].includes(fn) ? 2 : 1)) fail(node, 'Check the number of inputs to ' + fn + '.')
        const type = ['abs', 'min', 'max'].includes(fn) ? numeric[Math.max(...args.map(x => numeric.indexOf(x.type)))] : 'double'
        return { type: finite ? 'boolean' : type, read: env => {
          const first = Number(args[0].read(env))
          return call ? call(first, Number(args[1]?.read(env))) : Number.isFinite(first)
        } }
      }
      case 'UnaryExpression': {
        const x = expression(op)
        if (text(a) === '!') {
          expect(node, 'boolean', x)
          return { type: 'boolean', read: env => !x.read(env) }
        }
        if (!['+', '-'].includes(text(a))) break
        expect(node, 'double', x)
        return { type: x.type, read: env => Number(x.read(env)) * (text(a) === '-' ? -1 : 1) }
      }
      case 'TernaryExpression': {
        const test = expect(a, 'boolean', expression(a)), yes = expression(b), no = expression(c)
        const type = compatible(yes.type, no.type) ? yes.type : no.type
        expect(node, type, yes)
        return { type, read: env => test.read(env) ? yes.read(env) : no.read(env) }
      }
      case 'BinaryExpression': {
        const left = expression(a), right = expression(b), symbol = text(op)
        if (['&&', '||'].includes(symbol)) {
          expect(a, 'boolean', left)
          expect(b, 'boolean', right)
          return { type: 'boolean', read: env => symbol === '&&' ? left.read(env) && right.read(env) : left.read(env) || right.read(env) }
        }
        if (['==', '!='].includes(symbol)) {
          if (!compatible(left.type, right.type)) expect(node, right.type, left)
          return { type: 'boolean', read: env => (left.read(env) === right.read(env)) === (symbol === '==') }
        }
        expect(a, 'double', left)
        expect(b, 'double', right)
        const type = compatible(left.type, right.type) ? left.type : right.type
        const compare = ['<', '>', '<=', '>='].includes(symbol)
        if (!compare && !['+', '-', '*', '/', '%'].includes(symbol)) break
        return { type: compare ? 'boolean' : type, read: env => {
          const l = Number(left.read(env)), r = Number(right.read(env))
          if ((symbol === '/' || symbol === '%') && !r && type !== 'double') fail(node, 'Cannot divide an integer by zero.')
          switch (symbol) {
            case '<': return l < r
            case '>': return l > r
            case '<=': return l <= r
            case '>=': return l >= r
            case '+': return l + r
            case '-': return l - r
            case '*': return l * r
            case '/': return type === 'double' ? l / r : Math.trunc(l / r)
            default: return l % r
          }
        } }
      }
    }
    return fail(node, 'This browser checker doesn’t support “' + name.slice(0, 36) + '”. Try a simpler expression or download the Java file.')
  }

  function statement(node: SyntaxNode): Statement {
    const nodes = children(node)
    const [first, second, third, , other] = nodes
    switch (node.name) {
      case 'Block': {
        const previous = new Map(vars)
        const statements = nodes.slice(1, -1).map((item, i) => {
          if (nodes[i].name === 'ReturnStatement') fail(item, 'This line comes after return and can never run.')
          return statement(item)
        })
        for (const key of vars.keys()) if (!previous.has(key)) vars.delete(key)
        return env => {
          for (const execute of statements) {
            const result = execute(env)
            if (result !== undefined) return result
          }
        }
      }
      case 'ReturnStatement': {
        if (second.name === ';') fail(node, 'Return a value of type ' + returnType + '.')
        const result = expect(node, returnType, expression(second))
        return env => result.read(env)
      }
      case 'IfStatement': {
        const test = expect(second, 'boolean', expression(second)), yes = statement(third), no = other && statement(other)
        return env => test.read(env) ? yes(env) : no?.(env)
      }
      case 'LocalVariableDeclaration': {
        if (nodes.length !== 3 || second.name !== 'VariableDeclarator') break
        const [id, , init] = children(second)
        const name = text(id), type = text(first)
        if (!init) fail(node, 'Give ' + name + ' a starting value.')
        if (vars.has(name)) fail(node, name + ' already exists. Assign a value without repeating the type.')
        const x = expect(node, type, expression(init))
        vars.set(name, type)
        return env => { env.set(name, x.read(env)); return undefined }
      }
      case 'ExpressionStatement': {
        if (!['AssignmentExpression', 'UpdateExpression'].includes(first.name)) break
        const [a, b, rhs] = children(first)
        const [id, op] = a.name === 'UpdateOp' ? [b, a] : [a, b]
        const name = text(id), type = vars.get(name), operator = text(op)
        if (!type) fail(id, 'Unknown variable “' + name + '”.')
        if (operator === '=') {
          const x = expect(node, type, expression(rhs))
          return env => { env.set(name, x.read(env)); return undefined }
        }
        if (!numeric.includes(type) || !['++', '--', '+=', '-='].includes(operator)) break
        const amount = rhs && expect(node, type, expression(rhs))
        return env => {
          const delta = amount ? Number(amount.read(env)) : 1
          env.set(name, Number(env.get(name)) + (operator[0] === '+' ? delta : -delta))
          return undefined
        }
      }
    }
    return fail(node, 'Use local variables, assignments, if/else and return in the browser checker.')
  }
  const run = statement(block)
  return (inputs: string) => {
    const env = new Map(memory)
    const args = inputs.split(',').map(x => value(x.trim()))
    params.forEach(([, name], i) => env.set(name, args[i]))
    const result = run(env)
    if (result === undefined) throw Error('This input reaches the end without a return value. Check every branch.')
    for (const name of memory.keys()) memory.set(name, env.get(name)!)
    return result
  }
}

export function checkJava(lab: Lab, body: string) {
  const update = compile(lab, body)
  return lab.checks.map(([label, inputs, expected]) => {
    const actual = update(inputs)
    const passed = typeof expected === 'number' && typeof actual === 'number'
      ? Math.abs(expected - actual) < 0.000001 : actual === expected
    return { label, inputs, expected, actual, passed }
  })
}
