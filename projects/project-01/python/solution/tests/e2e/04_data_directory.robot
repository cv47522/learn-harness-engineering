*** Settings ***
Resource         resources.robot
Suite Setup      Boot Server
Suite Teardown   Kill Server

*** Test Cases ***
Documents Subdir Exists After Boot
    Directory Should Exist    ${KB_DATA_DIR}/documents

Index Subdir Exists After Boot
    Directory Should Exist    ${KB_DATA_DIR}/index
