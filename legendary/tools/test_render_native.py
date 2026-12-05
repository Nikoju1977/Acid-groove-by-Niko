import unittest
from render_native import sequence
class SequenceTests(unittest.TestCase):
    def test_timing(self):
        e,d=sequence([36,43],120,2)
        self.assertEqual(len(e),32)
        self.assertEqual(d,4)
        self.assertEqual(e[0],(bytes([144,36,100]),0))
        self.assertEqual(e[2],(bytes([144,43,100]),.25))
        self.assertLess(e[-1][1],d)
    def test_invalid(self):
        for args in [([],120,1),([128],120,1),([36],float("nan"),1),([36],120,0)]:
            with self.assertRaises(ValueError): sequence(*args)
if __name__=="__main__": unittest.main()
