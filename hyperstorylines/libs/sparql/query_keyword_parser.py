from sly import Lexer, Parser
import readline
import atexit
import os
import json

# COLOR = '\x1b[1;31m' # red
COLOR = '\x1b[1;32m'  # green
RESET = '\x1b[m'

BASE = os.path.dirname(os.path.abspath(__file__))
HISTORY_PATH = os.path.join(BASE, ".history")

MAKE_FLAT = True
DEFAULT_VAR = '[]'


class QueryLexer(Lexer):
    tokens = {TEXT}
    ignore = ' \t'
    literals = {'&', '|', '^', '!', '~', '(', ')'}

    # Tokens
    # WORD   = r'[^&|^!~()"]{1,}'      # at least one char which is not in `literals`
    # PHRASE = r'"[^"]*"'
    # TEXT = r'"[^"]*"|[^&|^!~()]{1,}'  # at least one char which is not in `literals`
    TEXT = r'([^"&|^!~()]{1,}|(".*?")){1,}'  # at least one char which is not in `literals` or a string of any characters in quotes

    @_(r'\n+')
    def newline(self, t):
        self.lineno += t.value.count('\n')

    def error(self, t):
        print("Illegal character '%s'" % t.value[0])
        self.index += 1


class QueryParser(Parser):
    tokens = QueryLexer.tokens

    precedence = (
        ('left', '&', '|', '!', '~'),
        ('right', '^'),
    )

    @_('expr')
    def statement(self, p):
        return p.expr

    @_('expr "&" expr')
    def expr(self, p):
        result = ['AND', p.expr0, p.expr1]
        if MAKE_FLAT:
            result = flatten(result)
        return result

    @_('expr "|" expr')
    def expr(self, p):
        result = ['OR', p.expr0, p.expr1]
        if MAKE_FLAT:
            result = flatten(result)
        return result

    @_('"^" expr', '"!" expr', '"~" expr')
    def expr(self, p):
        return ['NOT', p.expr]

    @_('"(" expr ")"')
    def expr(self, p):
        return p.expr

    @_('TEXT')
    def expr(self, p):
        return p.TEXT.strip(' ')


def flatten(data):
    key = data[0]

    values = []

    for item in data[1:]:
        if isinstance(item, list) and item[0] == key:
            values.extend(item[1:])
        else:
            values.append(item)

    return [key, *values]


def generate_search_in_entities(data, index):
    if isinstance(data, str):
        text = data
        var = DEFAULT_VAR

        if not text.startswith('"') and (':' in text):
            var, text = text.split(':', 1)
            print(var, text)

        text = text.strip('"')

        return f'{{ ?n {var} [rdfs:label ?fl{index}]. FILTER(CONTAINS(LCASE(STR(?fl{index})), "{str.lower(text)}") ) }}'
    elif isinstance(data, list):
        key = data[0]
        while isinstance(key, list):
            data = key
            key = data[0]
        print(key)
        values = data[1:]

        if key in ['NOT']:
            text = data[1]
            var = DEFAULT_VAR

            # if not text.startswith('"') and (':' in text):
            #     var, text = text.split(':', 1)
            #     print(var, text)
            #
            # text = text.strip('"')

            value = generate_search_in_entities(values, index)

            return f'FILTER NOT EXISTS {{ {value}  }}'

        elif key in ['AND']:
            values = [generate_search_in_entities(item, index * 100 + j) for j, item in enumerate(values)]
            text = '{' + ' '.join(values) + '}'

        elif key in ['OR']:
            values = [generate_search_in_entities(item, index * 100 + j) for j, item in enumerate(values)]
            text = '{' + 'UNION'.join(values) + '}'
        else:
            text = generate_search_in_entities(' '.join(values), index)
    else:
        text = ""

    return text


def generate_search_in_text(data, index=0):
    return ""


def parse_keywords(text):
    if text == '':
        return []
    print(f"Parsing : {text}")
    lexer = QueryLexer()
    parser = QueryParser()

    result = parser.parse(lexer.tokenize(text))

    if result is None:
        result = []
    return result


if __name__ == '__main__':
    lexer = QueryLexer()
    parser = QueryParser()

    text = """A"B"C & "F G H" & I J K"""

    result = parser.parse(lexer.tokenize(text))
    if isinstance(result, str):
        print(f'text: >{result}<')  # I uses `> <` to see if there are spaces
    else:
        print(f'data: {result}')
    # print(generate(result))
