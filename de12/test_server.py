import base64
import unittest

import server


def valid_pattern():
    return {
        "title": "あみぐるみ",
        "previewDescription": "丸い形の小さな作品です。",
        "estimateAssumptions": "並太毛糸と標準的なゲージで見積もっています。",
        "dimensions": {
            "heightCm": 8,
            "widthCm": 6,
            "depthCm": 6,
            "estimateNote": "綿の詰め方で変わります。",
        },
        "parts": [{
            "name": "本体",
            "construction": "in_rounds",
            "shape": "circle",
            "color": "#AABBCC",
            "x": 50,
            "y": 50,
            "width": 40,
            "height": 40,
            "count": 1,
            "setup": "わの作り目に細編み6目を編みます。",
            "steps": [
                {
                    "number": 1,
                    "unit": "round",
                    "baseStitches": 6,
                    "turningChains": 0,
                    "groups": [{"stitch": "sc", "count": 6}],
                    "endStitches": 6,
                    "instruction": "細編みを6目編みます。",
                },
                {
                    "number": 2,
                    "unit": "round",
                    "baseStitches": 6,
                    "turningChains": 0,
                    "groups": [{"stitch": "inc_sc", "count": 6}],
                    "endStitches": 12,
                    "instruction": "全ての目に増し目をします。",
                },
            ],
            "assemblyNote": "綿を詰めて形を整えます。",
        }],
        "yarns": [{
            "color": "#AABBCC",
            "colorName": "水色",
            "use": "本体",
            "fiber": "アクリル",
            "weight": "並太",
            "grams": 20,
        }],
        "tools": ["かぎ針 5/0号"],
        "timeHours": {"minimum": 2, "maximum": 4},
        "assembly": ["糸端を始末します。"],
        "notes": [],
    }


class ValidatePatternTests(unittest.TestCase):
    def test_accepts_consistent_stitch_counts(self):
        self.assertEqual(server.validate_pattern(valid_pattern())["title"], "あみぐるみ")

    def test_rejects_mismatched_stitch_totals(self):
        pattern = valid_pattern()
        pattern["parts"][0]["steps"][1]["endStitches"] = 11
        with self.assertRaisesRegex(ValueError, "totals"):
            server.validate_pattern(pattern)

    def test_rejects_step_unit_that_conflicts_with_construction(self):
        pattern = valid_pattern()
        pattern["parts"][0]["steps"][0]["unit"] = "row"
        with self.assertRaisesRegex(ValueError, "construction"):
            server.validate_pattern(pattern)

    def test_rejects_malformed_stitch_type(self):
        pattern = valid_pattern()
        pattern["parts"][0]["steps"][0]["groups"][0]["stitch"] = []
        with self.assertRaisesRegex(ValueError, "stitch type"):
            server.validate_pattern(pattern)


class ValidateRequestPayloadTests(unittest.TestCase):
    def test_requires_design_text_or_image(self):
        with self.assertRaisesRegex(server.RequestError, "Add design"):
            server.validate_request_payload({"item": "小物", "design": ""})

    def test_accepts_allowed_image_data_url(self):
        encoded_image = base64.b64encode(b"image-bytes").decode("ascii")
        payload = server.validate_request_payload({
            "item": "小物",
            "design": "",
            "imageDataUrl": f"data:image/png;base64,{encoded_image}",
        })
        self.assertEqual(payload["imageType"], "image/png")

    def test_rejects_unsupported_image_data_url(self):
        with self.assertRaisesRegex(server.RequestError, "JPEG, PNG, or WebP"):
            server.validate_request_payload({
                "item": "小物",
                "design": "",
                "imageDataUrl": "data:image/svg+xml;base64,PHN2Zz4=",
            })


if __name__ == "__main__":
    unittest.main()
