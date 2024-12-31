import React, { useState } from 'react';

const DocSorting = () => {
    // Mock data representing schools and their drawable resources
const schoolsData = [
    { name: "Agriculture & Enterprise Development", drawable: "agriculture_nature_vegetable.png" },
    { name: "Applied Human Sciences", drawable: "health.png" },
    { name: "Business", drawable: "business_economics_finance.png" },
    { name: "Economics", drawable: "business_economics_currency.png" },
    { name: "Education", drawable: "education_class.png" },
    { name: "Engineering & Technology", drawable: "engineering_electrical_energy_innovation.png" },
    { name: "Environmental Studies", drawable: "energy_plant.png" },
    { name: "Hospitality & Tourism", drawable: "hospitality_claw.png" },
    { name: "Humanities & Social Sciences", drawable: "humanities.png" },
    { name: "Law", drawable: "law_book.png" },
    { name: "Medicine", drawable: "medicine_health_hygieia1.png" },
    { name: "Public Health", drawable: "coronavirus.png" },
    { name: "Pure & Applied Sciences", drawable: "chemistry_network.png" },
    { name: "Visual & Performing Art", drawable: "theatre_shakespeare.png" },
    { name: "Confucius Institute", drawable: "philosophy_socrates.png" },
    { name: "Peace & Security Studies", drawable: "education_class.png" },
    { name: "Creative Arts, Film & Media Studies", drawable: "theatre_movie_camera.png" },
    { name: "Architecture", drawable: "architecture_sketch.png" }
];

// Function to retrieve schools without null fields
const setUpSchools = () => {
    return schoolsData.filter(school => school.drawable !== null);
};


    // State variables to hold categories and subfields
    const [generalLectureCategories] = useState([
        "Humanities",
        "Social Sciences",
        "Natural Sciences",
        "Formal Sciences",
        "Applied Sciences",
    ]);

    const [subFields] = useState([
        ["Agribusiness management & trade", "Agricultural resource management", "Agricultural science & technology"],
        ["Community resource management & extension", "Fashion design & marketing", "Food, nutrition & dietetics", "Recreation management & exercise science", "Physical and health education"],
        ["Management science", "Accounting & finance", "Business administration"],
        ["Applied economics", "Econometrics & statistics", "Economic theory"],
        ["Educational foundations", "Early childhood studies", "Educational communication & technology", "Education management, policy & curriculum studies", "Educational psychology", "Library & information science", "Special needs education"],
        ["Civil engineering", "Electrical & electronics engineering", "Mechanical engineering", "Energy technology", "Gas & petroleum engineering", "Computing & information technology"],
        ["Environmental education", "Environmental planning & development", "Environmental science", "Environmental studies & community development"],
        ["Hospitality management", "Tourism management"],
        ["English & linguistics", "Foreign Languages", "Literature", "Psychology", "Sociology", "Philosophy & religious studies", "History, archaeology & political studies", "Gender & development studies", "Geography", "Swahili & African languages", "Public policy & administration"],
        ["Private law", "Public law", "Criminal law", "Constitutional law", "Civil law", "Administrative law"],
        ["Human anatomy", "Medical physiology", "Medicine, therapeutics, dermatology & psychiatry", "Obstetrics & gynecology", "Paediatrics & child health", "Pathology", "Surgery & orthopaedics", "Nursing sciences", "Pharmacy & complementary(Alternative medicine)", "Medical laboratory science"],
        ["Health management & informatics", "Environmental & occupational health", "Community health", "Mental health"],
        ["Biochemistry & biotechnology", "Chemistry", "Physics", "Microbiology", "Mathematics", "Statistics & actuarial science", "Plant science(Botany)", "Zoology science"],
        ["Music & dance", "Fine art & design", "Theatre arts & film technology"],
        [],
        [],
        ["Film & theatre arts", "Communication & media studies"],
        ["Architecture & interior design", "Construction & real estate management", "Urban & environmental planning"],
        []
    ]);

    const [vidSubFields] = useState([
        ["Performing arts", "Visual arts", "History", "Home economics", "Languages & literature", "Law", "Philosophy", "Theology"],
        ["Anthropology", "Archaeology", "Economics", "Geography", "Political science", "Psychology", "Sociology", "Social work"],
        ["Biology", "Chemistry", "Earth science", "Space science", "Physics"],
        ["Computer science", "Mathematics", "Statistics"],
        ["Business", "Engineering & technology", "Medicine & health"],
    ]);

    // // Function to get subcategories based on field name
    // const getSubCategories = (fieldName) => {
    //     return docPlacerAndFinder[fieldName] || [];
    // };

    // Function to get main lecture field based on position
    const getMainLectureField = (pos) => {
        return generalLectureCategories[pos] || "Invalid position";
    };

    // Function to get subfields based on position
    const getSubFields = (position) => {
        return subFields[position] || [];
    };

    // Function to get lecture subfields based on position
    const getLectureSubFields = (position) => {
        return vidSubFields[position] || [];
    };

    const schools = setUpSchools();

    return (
        
        <div>
            <h1>Doc Sorting Component</h1>
            <p>Main Lecture Field: {getMainLectureField(1)}</p>
            <p>Subfields for position 1: {getSubFields(7).join(', ')}</p>
            <p>Lecture Subfields for position 2: {getLectureSubFields(2).join(', ')}</p>

            <div>
            <h1>Schools List</h1>
            <ul>
                {schools.map((school, index) => (
                    <li key={index}>
                        <h2>{school.name}</h2>
                        {school.drawable && <img src={school.drawable} alt={`${school.name} logo`} />}
                    </li>
                ))}
            </ul>
        </div>
        </div>

        
    );
};

export default DocSorting;
