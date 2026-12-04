import unittest
from engine.agent_director import choose, shortlist, FIELDS

def row(seed, score, valid=True):
    return dict({key: 1.0 for key in FIELDS}, seed=seed, valid=valid, score=score)

def report():
    return {"version":1,"candidates":[row(7,95),row(8,92),row(9,80),row(10,99,False)]}

class AgentDirectorTests(unittest.TestCase):
    def test_valid_choice(self):
        self.assertEqual(choose(report(),lambda rows,intent:{"seed":8,"reason":"More variation"})["seed"],8)
    def test_gate(self):
        for seed in (9,10,999,True):
            self.assertEqual(choose(report(),lambda rows,intent:{"seed":seed,"reason":"bad"})["seed"],7)
    def test_fallback(self):
        def offline(*args): raise OSError("offline")
        self.assertEqual(choose(report(),offline)["source"],"deterministic-fallback")
    def test_bad_metric(self):
        r=report()
        r["candidates"][0]["rmsDbfs"]=float("nan")
        with self.assertRaises(ValueError): shortlist(r)
    def test_no_valid(self):
        with self.assertRaises(ValueError): shortlist({"version":1,"candidates":[row(1,90,False)]})

if __name__=="__main__":
    unittest.main()
