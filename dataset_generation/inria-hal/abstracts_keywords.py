import spacy
import json
from tqdm import tqdm
import pandas as pd

from gensim.corpora import Dictionary
from gensim.models.ldamodel import LdaModel
from gensim.models.phrases import Phrases, ENGLISH_CONNECTOR_WORDS

from rdflib import Literal, URIRef, XSD

from inria_to_rdf import iri

tqdm.pandas()

def extract_abstracts(g_in, g_out, keyword_property='abstract_s'):
    print("Abstracts...")
    abstracts = list()

    q = f"""SELECT DISTINCT ?s ?abs ?lang WHERE {{ 
        ?s a <http://example.com/test#Paper>.
        ?s <http://example.com/test#language_s> ?lang.
        ?s {'<' + iri(g_in, keyword_property) + '>'} ?abs.
        }}"""
    print(q)
    res = json.loads(g_in.query(q).serialize(format='json'))
    for binding in tqdm(res['results']['bindings']):
        doc_uri = binding['s']['value']
        abstract = binding['abs']['value']
        lang = binding['lang']['value']
        abstracts.append((doc_uri, abstract, lang))
    df = pd.DataFrame(abstracts, columns=['doc_uri', 'abstract', 'lang'])
    return df


def abstracts_keywords(df):
    nlp_en = spacy.load('en_core_web_lg')
    nlp_fr = spacy.load('fr_core_news_sm')

    corpus_clean = df[df.lang == 'en'].abstract.progress_apply(
        lambda x: [token.lemma_.lower() for token in nlp_en(x) if
                   token.is_alpha and not token.is_stop and token.lemma_ not in nlp_fr.Defaults.stop_words])

    phrase_model = Phrases(corpus_clean, min_count=1, threshold=1, connector_words=ENGLISH_CONNECTOR_WORDS)
    corpus_ngram = corpus_clean.progress_apply(lambda x: phrase_model[x])
    dict_ngram = Dictionary(corpus_ngram)
    corpus_bow_ngram = [dict_ngram.doc2bow(line) for line in tqdm(corpus_ngram)]
    lda = LdaModel(corpus_bow_ngram,
                   num_topics=30,
                   id2word=dict_ngram,
                   random_state=42)
    for i in range(lda.num_topics):
        terms = lda.show_topic(i, topn=15)
        print([x[0] for x in terms])

    def keywords_lda(line):
        # print(line)
        topics = lda.get_document_topics(dict_ngram.doc2bow(line))
        line_words = set()
        for topic_id, p_t in topics:
            topic_words = lda.get_topic_terms(topic_id, 30)
            for word_id, p_w in topic_words:
                word = dict_ngram.id2token[word_id]
                # print(word)
                if word in line:
                    line_words.add(word)

        return line_words

    keywords_series = corpus_ngram.progress_apply(keywords_lda)
    df['keywords'] = keywords_series.apply(lambda x: list(x))
    df.keywords.fillna("", inplace=True)
    return df


def handle_abstracts(g_in, g_out):
    print("Abstracts...")
    df = extract_abstracts(g_in, g_out)

    df_kw = abstracts_keywords(df)

    df_kw.keywords.fillna('', inplace=True)
    for row in df_kw.iloc:
        doc_uri = row['doc_uri']
        keywords = row['keywords']
        for kw in keywords:
            if kw != '':
                g_out.add((URIRef(doc_uri), iri(g_out, 'keyword_topic'), Literal(kw.strip("'"), datatype=XSD.string)))
