Feature: Create and edit subjects
  In order that the platform reflects the curriculum
  As an administrator
  I want to create subjects and edit their details

  Background:
    Given there is an active subject with a published test and an archived subject
    And I am logged in as an administrator

  Scenario: The list shows every subject with its status and published tests
    When I visit "/admin"
    And I open "Subjects" from the administration sidebar
    Then I should be on "/admin/subjects"
    And the active subject should be listed as "Active" with "1 published test"
    And the archived subject should be listed as "Archived" with "0 published tests"

  Scenario: A new subject appears in the public list
    When I visit "/admin/subjects"
    And I follow the link "New subject"
    And I fill in the subject form with a new name and the description "Relational databases"
    And I click the button "Create subject"
    Then I should be on "/admin/subjects"
    And I should see the new subject in the list
    When I visit "/subjects"
    Then I should see the new subject

  Scenario: A name already in use shows the backend error
    When I visit "/admin/subjects/new"
    And I fill in the subject form with the name of the active subject
    And I click the button "Create subject"
    Then I should see "A subject with this name already exists" next to the "name" field

  Scenario: Edited details are shown everywhere
    When I visit "/admin/subjects"
    And I edit the active subject
    And I fill in the subject form with a new name and the description "Updated description"
    And I click the button "Save changes"
    Then I should be on "/admin/subjects"
    And I should see the new subject in the list
    When I open the public page of the active subject
    Then I should see the heading of the new subject
    And I should see "Updated description"

  Scenario: The subjects admin page fits on a phone
    Given I use a phone screen
    When I visit "/admin/subjects"
    Then the page should not scroll horizontally
