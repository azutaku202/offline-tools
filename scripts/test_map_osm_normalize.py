import unittest
from map_osm_normalize import normalize, encode

FIXTURE = b'''<osm version="0.6"><bounds minlon="139.7" minlat="35.6" maxlon="139.8" maxlat="35.7"/><node id="9007199254740993" lon="139.7000001" lat="35.6000001"/><node id="2" lon="139.7000002" lat="35.6000002"><tag k="name:ja" v="test"/></node><node id="3" lon="139.7000003" lat="35.6000003"/><way id="5"><nd ref="9007199254740993"/><nd ref="2"/><tag k="highway" v="footway"/><tag k="access" v="private"/></way><way id="6"><nd ref="2"/><nd ref="3"/><nd ref="9007199254740993"/><nd ref="2"/><tag k="building" v="yes"/></way><relation id="7"><member type="way" ref="6" role="outer"/><member type="way" ref="99" role="inner"/><tag k="natural" v="water"/></relation></osm>'''

class Tests(unittest.TestCase):
    def test_exact(self):
        d = normalize(FIXTURE)
        self.assertEqual([n['id'] for n in d['elements']['node']], ['2','3','9007199254740993'])
        self.assertEqual(d['elements']['node'][2]['xy'], [1397000001,356000001])
        self.assertEqual(d['elements']['way'][0]['nodes'], ['9007199254740993','2'])
        self.assertEqual(d['elements']['way'][0]['tags']['access'], 'private')
        self.assertEqual(d['elements']['way'][0]['layers'], ['road'])
        self.assertEqual(d['elements']['way'][1]['layers'], ['building'])
        self.assertEqual(d['missingRelationMembers'], [['7','way','99','inner']])
        self.assertEqual(encode(d), encode(normalize(FIXTURE)))
    def test_reject(self):
        for broken in (FIXTURE.replace(b'ref="2"',b'ref="999"'), FIXTURE.replace(b'139.7000001',b'139.70000001'), FIXTURE.replace(b'id="3"',b'id="2"'), FIXTURE.replace(b'35.6000001',b'91'), b'<!DOCTYPE osm [<!ENTITY a "x">]>'+FIXTURE, FIXTURE.replace(b'version="0.6"',b'version="0.5"'), FIXTURE.replace(b'k="access"',b'k="highway"')):
            with self.subTest(broken=broken[:40]), self.assertRaises(ValueError):
                normalize(broken)

if __name__ == '__main__':
    unittest.main()
