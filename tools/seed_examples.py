"""Write the example records that show the format until real records are submitted.

Every record here has "example": true and the site labels it as an illustration, not a real offering.
Run once: python tools/seed_examples.py   (delete these files when real records replace them)
"""
import json, os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
os.chdir(ROOT)
os.makedirs("data/listings", exist_ok=True)
os.makedirs("data/organizations", exist_ok=True)
D = "2026-11-29"
base = dict(status="published", source="user", license="ODbL 1.0 (record text: CC BY 4.0; photos keep their own licenses)",
            contributor="Only Farms (example)", published_at=D, updated_at=D, example=True, location_precision="county")

L = [
 dict(id="of-land-0001", slug="160-acre-cropland-story-county-ia", category="land", type="Farmland",
  title="160-acre cropland quarter near Ames", county="Story County", state="IA", fips="19169", location_public=dict(lat=42.04, lng=-93.46),
  summary="A square quarter section of row-crop ground in central Iowa, mostly tillable, with tile drainage and gravel road frontage on two sides.",
  description="This example shows how a land record reads: the acreage, how much of it is tillable, what the contributor knows about the soils and drainage, and where to check official soil maps.\n\nA real record would add the contributor's own photos, the farm's FSA tract information if they wish to share it, and any lease that runs with the land.",
  attributes=dict(acres=160, tillable_acres=148, soils="Contributor note: mostly loams on gentle slopes. Check the map units on the USDA Web Soil Survey.", water="Pattern tile, outlets to a county drainage ditch. No irrigation.", buildings="None. Bare ground.", tax_note="Taxed as agricultural land. See the county assessor for the current figure.", zoning="A-1 Agricultural", access="Gravel road on the north and east sides"),
  photos=["farmer-and-tractor-planting"], price_text="Not stated"),
 dict(id="of-land-0002", slug="240-acre-timber-hunting-vernon-county-wi", category="land", type="Hunting land",
  title="240 acres of ridge timber and hunting ground in the Driftless", county="Vernon County", state="WI", fips="55123", location_public=dict(lat=43.6, lng=-90.83),
  summary="Steep hardwood ridges and a hay-field bottom in southwest Wisconsin's Driftless Area, with a spring creek along the east line.",
  description="An example of a recreational land record. The map point is the middle of the county: the contributor has chosen not to publish the tract's exact location, which is the default on Only Farms.",
  attributes=dict(acres=240, tillable_acres=22, soils="Contributor note: silt loam on the bottom field, thin soils on the ridges.", water="Spring-fed creek on the east line; one pond.", buildings="Pole shed, 30 x 40.", zoning="Agricultural / forestry", access="Town road to the bottom field; a field lane up the ridge"),
  photos=["ford-tractor-sweden"], price_text="Not stated"),
 dict(id="of-land-0003", slug="640-acre-native-pasture-cherry-county-ne", category="land", type="Ranch land",
  title="640-acre section of native Sandhills pasture", county="Cherry County", state="NE", fips="31031", location_public=dict(lat=42.55, lng=-101.12),
  summary="One full section of native grass in the Nebraska Sandhills, fenced in two pastures, with a windmill and stock tank in each.",
  description="An example ranch-land record. Fencing and water are the details ranchers ask about first, so they sit near the top of the record.",
  attributes=dict(acres=640, tillable_acres=0, soils="Contributor note: sandy soils under native grass. Not suited to cropping.", water="Two windmills with stock tanks.", buildings="Working corral and loading chute.", tax_note="Grassland valuation. See the county assessor.", zoning="Agricultural", access="Ranch road from the state highway, about four miles"),
  photos=["green-tractor-on-a-country-road"], price_text="Not stated"),
 dict(id="of-equip-0001", slug="case-ih-maxxum-5150-stearns-county-mn", category="equipment", type="Tractor",
  title="Case IH Maxxum 5150 with front weight bracket", county="Stearns County", state="MN", fips="27145", location_public=dict(lat=45.55, lng=-94.61),
  summary="A mid-size row-crop tractor with cab, front weight bracket and three-point hitch, used for hay and loader work.",
  description="An example equipment record. Make, model, year, hours and condition are the five facts every buyer and researcher looks for, so every equipment record carries them.",
  attributes=dict(make="Case IH", model="Maxxum 5150", year=1993, hours=8200, condition="Good", horsepower=125, service_history="Example entry: engine oil and filters every 250 hours; new front tires two seasons ago.", attachments="Front weight bracket"),
  photos=["case-ih-maxxum-5150"], org="of-org-0001", price_text="Not stated"),
 dict(id="of-equip-0002", slug="small-square-baler-accumulator-lancaster-county-pa", category="equipment", type="Baler",
  title="Small square baler with bale accumulator", county="Lancaster County", state="PA", fips="42071", location_public=dict(lat=40.04, lng=-76.25),
  summary="A small square baler pulled with a ten-bale accumulator, set up for one-person haying.",
  description="An example of an implement record: the make and model of each piece, and what is included with it.",
  attributes=dict(make="Example make", model="Square baler with accumulator", year=2015, condition="Good", service_history="Example entry: knotters timed and chains replaced before last season.", attachments="Bale accumulator"),
  photos=["baling-small-square-bales", "baling-small-square-bales-with-accumulator"], org="of-org-0001", price_text="Not stated"),
 dict(id="of-equip-0003", slug="john-deere-4020-restored-cass-county-nd", category="equipment", type="Tractor",
  title="John Deere 4020, restored", county="Cass County", state="ND", fips="38017", location_public=dict(lat=46.93, lng=-97.25),
  summary="A restored 1960s row-crop tractor, shown at tractor shows and still used for light chores.",
  description="An example of a collector's equipment record. Older machines often have more history than hours, so the service history field does the work here.",
  attributes=dict(make="John Deere", model="4020", year=1967, condition="Excellent", horsepower=95, service_history="Example entry: engine rebuilt and repainted during restoration."),
  photos=["1967-john-deere-model-4020-pic1"], price_text="Not stated"),
 dict(id="of-live-0001", slug="angus-cross-bred-heifers-lawrence-county-mo", category="livestock", type="Cattle",
  title="25 Angus-cross bred heifers", county="Lawrence County", state="MO", fips="29109", location_public=dict(lat=37.11, lng=-93.83),
  summary="A uniform group of black Angus-cross heifers, bred for spring calving.",
  description="An example livestock record. Livestock records publish the county only: no farm, barn or pasture point ever appears on the map, for biosecurity and theft reasons.",
  attributes={"breed": "Angus cross", "head": 25, "class": "Bred heifers", "age": "About 2 years", "health_note": "Contributor's statement: vaccinated on a herd program; ask for records."}),
 dict(id="of-live-0002", slug="quarter-horse-geldings-weld-county-co", category="livestock", type="Horses",
  title="Two registered Quarter Horse geldings", county="Weld County", state="CO", fips="08123", location_public=dict(lat=40.55, lng=-104.39),
  summary="Two ranch-broke geldings, used for sorting cattle and trail riding.",
  description="An example horse record. Registration and use are the facts most people want first.",
  attributes={"breed": "American Quarter Horse", "head": 2, "class": "Geldings", "age": "8 and 11 years", "registration": "Registered (papers held by the contributor)", "health_note": "Contributor's statement: current on vaccinations and Coggins."}),
 dict(id="of-live-0003", slug="katahdin-hair-sheep-ewes-bourbon-county-ky", category="livestock", type="Sheep",
  title="Katahdin hair sheep ewes", county="Bourbon County", state="KY", fips="21017", location_public=dict(lat=38.21, lng=-84.22),
  summary="A small flock of Katahdin ewes from a grass-based farm. Hair sheep: no shearing needed.",
  description="An example sheep record.",
  attributes={"breed": "Katahdin", "head": 18, "class": "Ewes", "age": "1 to 4 years", "health_note": "Contributor's statement: grass-raised, FAMACHA-scored."}),
 dict(id="of-serv-0001", slug="custom-hay-baling-marathon-county-wi", category="services", type="Custom field work",
  title="Custom hay baling, small squares and rounds", county="Marathon County", state="WI", fips="55073", location_public=dict(lat=44.9, lng=-89.76),
  summary="Mowing, raking and baling for small farms and hobby acreages within about 40 miles.",
  description="An example service record. Service records say where the work is done and when, so neighbors can find each other.",
  attributes=dict(service_area="About 40 miles around Wausau", season="May to September", equipment_used="Disc mower, rotary rake, small square baler with accumulator, round baler", experience="Example entry: 12 seasons of custom work", rates="Per bale or per acre; ask"),
  photos=["baling-hay-with-accumulator"]),
 dict(id="of-serv-0002", slug="custom-tillage-planting-champaign-county-il", category="services", type="Custom field work",
  title="Custom tillage and planting", county="Champaign County", state="IL", fips="17019", location_public=dict(lat=40.14, lng=-88.2),
  summary="Spring and fall tillage and planting for absentee owners and small operators in east-central Illinois.",
  description="An example of a field-work service record.",
  attributes=dict(service_area="Champaign and neighboring counties", season="Spring and fall", equipment_used="Field cultivator, 16-row planter", experience="Example entry: family operation", rates="Per acre; ask"),
  photos=["farmer-and-tractor-tilling-soil"]),
 dict(id="of-serv-0003", slug="center-pivot-repair-buffalo-county-ne", category="services", type="Irrigation services",
  title="Center pivot service and repair", county="Buffalo County", state="NE", fips="31019", location_public=dict(lat=40.86, lng=-99.07),
  summary="Pivot start-up, winterizing, tire and gearbox work, and panel troubleshooting in central Nebraska.",
  description="An example irrigation service record.",
  attributes=dict(service_area="Central Nebraska, Platte Valley", season="March to November", equipment_used="Service truck with boom", experience="Example entry: works on most pivot brands", rates="Hourly plus parts; ask")),
]
for r in L:
    json.dump({**base, **r}, open(f"data/listings/{r['id']}.json", "w", encoding="utf-8"), indent=2, ensure_ascii=False)

org = dict(id="of-org-0001", slug="example-implement-co", name="Example Implement Co.", kind="Equipment dealer",
           county="Stearns County", state="MN",
           bio="An example dealer profile. A real dealer would publish its public inventory here as equipment records, with one shared inbox for questions, so no salesperson's personal phone number goes on the open internet.",
           example=True)
json.dump(org, open("data/organizations/of-org-0001.json", "w", encoding="utf-8"), indent=2)
print("wrote", len(L), "records and 1 organization")
